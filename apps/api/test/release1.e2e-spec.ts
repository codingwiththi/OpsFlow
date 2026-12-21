import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

type AuthBody = {
  accessToken: string;
  organization: { id: string; slug: string };
  user: { id: string };
};

type ProcessBody = {
  id: string;
  status: string;
  phases: Array<{ id: string; order: number; isTerminal: boolean }>;
};

type CaseBody = {
  id: string;
  code: string;
  status: string;
  currentPhaseId: string;
  events: Array<{ type: string }>;
};

describe('Release 1 HTTP (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.caseEvent.deleteMany();
    await prisma.case.deleteMany();
    await prisma.phaseTransition.deleteMany();
    await prisma.phase.deleteMany();
    await prisma.process.deleteMany();
    await prisma.user.deleteMany();
    await prisma.organization.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  async function register(slug: string): Promise<AuthBody> {
    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        organizationName: `Org ${slug}`,
        organizationSlug: slug,
        name: 'Operador',
        email: `ops@${slug}.test`,
        password: 'senha-segura',
      })
      .expect(201);

    return response.body as AuthBody;
  }

  async function publishLinearProcess(token: string): Promise<ProcessBody> {
    const created = await request(app.getHttpServer())
      .post('/processes')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Onboarding B2B', description: 'Fluxo comercial' })
      .expect(201);

    const processId = (created.body as { id: string }).id;

    const triage = await request(app.getHttpServer())
      .post(`/processes/${processId}/phases`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Triagem',
        order: 0,
        slaHours: 24,
        capacity: 3,
        estimatedHours: 4,
      })
      .expect(201);

    const technical = await request(app.getHttpServer())
      .post(`/processes/${processId}/phases`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Validação técnica',
        order: 1,
        slaHours: 48,
        capacity: 2,
      })
      .expect(201);

    const done = await request(app.getHttpServer())
      .post(`/processes/${processId}/phases`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Go-live',
        order: 2,
        isTerminal: true,
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/processes/${processId}/transitions`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        fromPhaseId: (triage.body as { id: string }).id,
        toPhaseId: (technical.body as { id: string }).id,
        label: 'Aprovar',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/processes/${processId}/transitions`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        fromPhaseId: (technical.body as { id: string }).id,
        toPhaseId: (done.body as { id: string }).id,
        label: 'Concluir',
      })
      .expect(201);

    const published = await request(app.getHttpServer())
      .post(`/processes/${processId}/publish`)
      .set('Authorization', `Bearer ${token}`)
      .expect(201);

    return published.body as ProcessBody;
  }

  it('mantém /health público e exige JWT nas rotas de domínio', async () => {
    await request(app.getHttpServer()).get('/health').expect(200);
    await request(app.getHttpServer()).get('/processes').expect(401);
    await request(app.getHttpServer()).get('/cases').expect(401);
  });

  it('isola processos e casos entre organizações', async () => {
    const alpha = await register('alpha-co');
    const beta = await register('beta-co');
    const process = await publishLinearProcess(alpha.accessToken);

    await request(app.getHttpServer())
      .get(`/processes/${process.id}`)
      .set('Authorization', `Bearer ${beta.accessToken}`)
      .expect(404);

    const listed = await request(app.getHttpServer())
      .get('/processes')
      .set('Authorization', `Bearer ${beta.accessToken}`)
      .expect(200);
    expect(listed.body).toEqual([]);

    const createdCase = await request(app.getHttpServer())
      .post('/cases')
      .set('Authorization', `Bearer ${alpha.accessToken}`)
      .send({
        processId: process.id,
        title: 'Cliente Atlas',
        clientName: 'Atlas',
      })
      .expect(201);

    const caseId = (createdCase.body as CaseBody).id;

    await request(app.getHttpServer())
      .get(`/cases/${caseId}`)
      .set('Authorization', `Bearer ${beta.accessToken}`)
      .expect(404);

    await request(app.getHttpServer())
      .post(`/cases/${caseId}/move`)
      .set('Authorization', `Bearer ${beta.accessToken}`)
      .send({ toPhaseId: process.phases[1]?.id })
      .expect(404);

    const betaCases = await request(app.getHttpServer())
      .get('/cases')
      .set('Authorization', `Bearer ${beta.accessToken}`)
      .expect(200);
    expect(betaCases.body).toEqual([]);
  });

  it('cria caso, move por transição válida e registra CaseEvent', async () => {
    const alpha = await register('fluxo-ok');
    const process = await publishLinearProcess(alpha.accessToken);
    const start = process.phases.find((phase) => phase.order === 0);
    const next = process.phases.find((phase) => phase.order === 1);
    const terminal = process.phases.find((phase) => phase.isTerminal);

    const created = await request(app.getHttpServer())
      .post('/cases')
      .set('Authorization', `Bearer ${alpha.accessToken}`)
      .send({ processId: process.id, title: 'Cliente Norte' })
      .expect(201);

    const opened = created.body as CaseBody;
    expect(opened.status).toBe('OPEN');
    expect(opened.currentPhaseId).toBe(start?.id);
    expect(opened.events.map((event) => event.type)).toEqual(['case.created']);

    const moved = await request(app.getHttpServer())
      .post(`/cases/${opened.id}/move`)
      .set('Authorization', `Bearer ${alpha.accessToken}`)
      .send({ toPhaseId: next?.id })
      .expect(201);

    expect((moved.body as CaseBody).status).toBe('IN_PROGRESS');
    expect((moved.body as CaseBody).currentPhaseId).toBe(next?.id);

    const completed = await request(app.getHttpServer())
      .post(`/cases/${opened.id}/move`)
      .set('Authorization', `Bearer ${alpha.accessToken}`)
      .send({ toPhaseId: terminal?.id })
      .expect(201);

    const finished = completed.body as CaseBody;
    expect(finished.status).toBe('COMPLETED');
    expect(finished.events.map((event) => event.type)).toEqual([
      'case.created',
      'case.moved',
      'case.moved',
      'case.completed',
    ]);
  });

  it('rejeita transição inválida e salto que ignora o grafo', async () => {
    const alpha = await register('fluxo-invalido');
    const process = await publishLinearProcess(alpha.accessToken);
    const terminal = process.phases.find((phase) => phase.isTerminal);

    const created = await request(app.getHttpServer())
      .post('/cases')
      .set('Authorization', `Bearer ${alpha.accessToken}`)
      .send({ processId: process.id, title: 'Cliente Sul' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/cases/${(created.body as CaseBody).id}/move`)
      .set('Authorization', `Bearer ${alpha.accessToken}`)
      .send({ toPhaseId: terminal?.id })
      .expect(409);

    const unchanged = await request(app.getHttpServer())
      .get(`/cases/${(created.body as CaseBody).id}`)
      .set('Authorization', `Bearer ${alpha.accessToken}`)
      .expect(200);

    expect((unchanged.body as CaseBody).status).toBe('OPEN');
    expect((unchanged.body as CaseBody).events).toHaveLength(1);
  });

  it('não abre caso em processo DRAFT e não autentica senha errada', async () => {
    const alpha = await register('draft-co');

    const draft = await request(app.getHttpServer())
      .post('/processes')
      .set('Authorization', `Bearer ${alpha.accessToken}`)
      .send({ name: 'Rascunho' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/cases')
      .set('Authorization', `Bearer ${alpha.accessToken}`)
      .send({
        processId: (draft.body as { id: string }).id,
        title: 'Ainda não',
      })
      .expect(409);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        organizationSlug: 'draft-co',
        email: 'ops@draft-co.test',
        password: 'senha-errada',
      })
      .expect(401);
  });
});
