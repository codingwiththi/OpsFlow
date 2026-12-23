import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import {
  CreateCaseUseCase,
  GetCaseUseCase,
  ListCasesUseCase,
  MoveCaseUseCase,
} from '../application/cases/case.use-cases';
import { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { CreateCaseDto } from './dto/create-case.dto';
import { ListCasesDto } from './dto/list-cases.dto';
import { MoveCaseDto } from './dto/move-case.dto';

@Controller('cases')
export class CasesController {
  constructor(
    private readonly createCase: CreateCaseUseCase,
    private readonly listCases: ListCasesUseCase,
    private readonly getCase: GetCaseUseCase,
    private readonly moveCase: MoveCaseUseCase,
  ) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateCaseDto) {
    return this.createCase.execute(user.organizationId, user.id, dto);
  }

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: ListCasesDto) {
    return this.listCases.execute(user.organizationId, query);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.getCase.execute(user.organizationId, id);
  }

  @Post(':id/move')
  move(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: MoveCaseDto,
  ) {
    return this.moveCase.execute(user.organizationId, user.id, id, dto);
  }
}
