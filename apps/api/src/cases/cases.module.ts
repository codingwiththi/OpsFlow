import { Module } from '@nestjs/common';
import {
  CreateCaseUseCase,
  GetCaseUseCase,
  ListCasesUseCase,
  MoveCaseUseCase,
} from '../application/cases/case.use-cases';
import { CasesController } from './cases.controller';

@Module({
  controllers: [CasesController],
  providers: [
    CreateCaseUseCase,
    ListCasesUseCase,
    GetCaseUseCase,
    MoveCaseUseCase,
  ],
})
export class CasesModule {}
