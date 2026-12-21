import { IsEnum, IsOptional, IsString } from 'class-validator';
import { CaseStatus } from '../../generated/prisma/enums';

export class ListCasesDto {
  @IsOptional()
  @IsString()
  processId?: string;

  @IsOptional()
  @IsEnum(CaseStatus)
  status?: CaseStatus;
}
