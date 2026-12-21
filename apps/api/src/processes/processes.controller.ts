import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { CreatePhaseDto } from './dto/create-phase.dto';
import { CreateProcessDto } from './dto/create-process.dto';
import { CreateTransitionDto } from './dto/create-transition.dto';
import { UpdatePhaseDto } from './dto/update-phase.dto';
import { UpdateProcessDto } from './dto/update-process.dto';
import { ProcessesService } from './processes.service';

@Controller('processes')
export class ProcessesController {
  constructor(private readonly processes: ProcessesService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateProcessDto) {
    return this.processes.create(user.organizationId, dto);
  }

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.processes.list(user.organizationId);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.processes.get(user.organizationId, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateProcessDto,
  ) {
    return this.processes.update(user.organizationId, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.processes.remove(user.organizationId, id);
  }

  @Post(':id/publish')
  publish(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.processes.publish(user.organizationId, id);
  }

  @Post(':id/archive')
  archive(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.processes.archive(user.organizationId, id);
  }

  @Post(':id/phases')
  createPhase(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: CreatePhaseDto,
  ) {
    return this.processes.createPhase(user.organizationId, id, dto);
  }

  @Patch(':id/phases/:phaseId')
  updatePhase(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('phaseId') phaseId: string,
    @Body() dto: UpdatePhaseDto,
  ) {
    return this.processes.updatePhase(user.organizationId, id, phaseId, dto);
  }

  @Delete(':id/phases/:phaseId')
  removePhase(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('phaseId') phaseId: string,
  ) {
    return this.processes.removePhase(user.organizationId, id, phaseId);
  }

  @Post(':id/transitions')
  createTransition(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: CreateTransitionDto,
  ) {
    return this.processes.createTransition(user.organizationId, id, dto);
  }

  @Delete(':id/transitions/:transitionId')
  removeTransition(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('transitionId') transitionId: string,
  ) {
    return this.processes.removeTransition(
      user.organizationId,
      id,
      transitionId,
    );
  }
}
