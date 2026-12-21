import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class MoveCaseDto {
  @IsString()
  @MinLength(1)
  toPhaseId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
