import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateTransitionDto {
  @IsString()
  @MinLength(1)
  fromPhaseId!: string;

  @IsString()
  @MinLength(1)
  toPhaseId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  label?: string;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  condition?: string;
}
