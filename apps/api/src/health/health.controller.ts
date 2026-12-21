import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';
import { HealthReport } from './health.types';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  check(): Promise<HealthReport> {
    return this.healthService.check();
  }
}
