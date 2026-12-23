import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ArchiveProcessUseCase,
  CreatePhaseUseCase,
  CreateProcessUseCase,
  CreateTransitionUseCase,
  DeletePhaseUseCase,
  DeleteProcessUseCase,
  DeleteTransitionUseCase,
  GetProcessUseCase,
  ListProcessesUseCase,
  PublishProcessUseCase,
  UpdatePhaseUseCase,
  UpdateProcessUseCase,
} from '../application/processes/process.use-cases';
import { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { CreatePhaseDto } from './dto/create-phase.dto';
import { CreateProcessDto } from './dto/create-process.dto';
import { CreateTransitionDto } from './dto/create-transition.dto';
import { UpdatePhaseDto } from './dto/update-phase.dto';
import { UpdateProcessDto } from './dto/update-process.dto';

@Controller('processes')
export class ProcessesController {
  constructor(
    private readonly createProcess: CreateProcessUseCase,
    private readonly listProcesses: ListProcessesUseCase,
    private readonly getProcess: GetProcessUseCase,
    private readonly updateProcess: UpdateProcessUseCase,
    private readonly deleteProcess: DeleteProcessUseCase,
    private readonly publishProcess: PublishProcessUseCase,
    private readonly archiveProcess: ArchiveProcessUseCase,
    private readonly createPhase: CreatePhaseUseCase,
    private readonly updatePhase: UpdatePhaseUseCase,
    private readonly deletePhase: DeletePhaseUseCase,
    private readonly createTransition: CreateTransitionUseCase,
    private readonly deleteTransition: DeleteTransitionUseCase,
  ) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateProcessDto) {
    return this.createProcess.execute(user.organizationId, dto);
  }

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.listProcesses.execute(user.organizationId);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.getProcess.execute(user.organizationId, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateProcessDto,
  ) {
    return this.updateProcess.execute(user.organizationId, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.deleteProcess.execute(user.organizationId, id);
  }

  @Post(':id/publish')
  publish(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.publishProcess.execute(user.organizationId, id);
  }

  @Post(':id/archive')
  archive(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.archiveProcess.execute(user.organizationId, id);
  }

  @Post(':id/phases')
  createPhaseHandler(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: CreatePhaseDto,
  ) {
    return this.createPhase.execute(user.organizationId, id, dto);
  }

  @Patch(':id/phases/:phaseId')
  updatePhaseHandler(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('phaseId') phaseId: string,
    @Body() dto: UpdatePhaseDto,
  ) {
    return this.updatePhase.execute(user.organizationId, id, phaseId, dto);
  }

  @Delete(':id/phases/:phaseId')
  removePhase(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('phaseId') phaseId: string,
  ) {
    return this.deletePhase.execute(user.organizationId, id, phaseId);
  }

  @Post(':id/transitions')
  createTransitionHandler(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: CreateTransitionDto,
  ) {
    return this.createTransition.execute(user.organizationId, id, dto);
  }

  @Delete(':id/transitions/:transitionId')
  removeTransition(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('transitionId') transitionId: string,
  ) {
    return this.deleteTransition.execute(user.organizationId, id, transitionId);
  }
}
