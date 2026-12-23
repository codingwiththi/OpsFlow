import { Module } from '@nestjs/common';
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
import { ProcessesController } from './processes.controller';

@Module({
  controllers: [ProcessesController],
  providers: [
    CreateProcessUseCase,
    ListProcessesUseCase,
    GetProcessUseCase,
    UpdateProcessUseCase,
    DeleteProcessUseCase,
    PublishProcessUseCase,
    ArchiveProcessUseCase,
    CreatePhaseUseCase,
    UpdatePhaseUseCase,
    DeletePhaseUseCase,
    CreateTransitionUseCase,
    DeleteTransitionUseCase,
  ],
})
export class ProcessesModule {}
