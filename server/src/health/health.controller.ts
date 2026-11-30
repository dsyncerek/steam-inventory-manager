import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

export class HealthDto {
  status: 'ok' | 'error';
  database: 'up' | 'down';
}

@Controller('health')
@ApiTags('Health')
export class HealthController {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  @Get()
  @ApiServiceUnavailableResponse({ type: HealthDto, description: 'Database is unreachable' })
  async check(): Promise<HealthDto> {
    try {
      await this.dataSource.query('SELECT 1');
    } catch {
      throw new ServiceUnavailableException({ status: 'error', database: 'down' } satisfies HealthDto);
    }

    return { status: 'ok', database: 'up' };
  }
}
