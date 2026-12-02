import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetHealthStatusUseCase } from '../application/get-health-status.use-case';

@Controller('health')
@ApiTags('Health')
export class HealthController {
  constructor(
    private readonly getHealthStatusUseCase: GetHealthStatusUseCase,
  ) {}

  @Get('live')
  @ApiOperation({ summary: 'Kiểm tra API đang hoạt động' })
  @ApiOkResponse({ description: 'API đang hoạt động.' })
  checkLive() {
    return this.getHealthStatusUseCase.executeLive();
  }

  @Get('ready')
  @ApiOperation({ summary: 'Kiểm tra API sẵn sàng phục vụ' })
  @ApiOkResponse({ description: 'API và các dependency đã sẵn sàng.' })
  checkReady() {
    const status = this.getHealthStatusUseCase.executeReady();
    if (status.status !== 'ready') {
      throw new ServiceUnavailableException(status);
    }
    return status;
  }
}
