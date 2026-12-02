import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { LeaderboardService } from '../application/leaderboard.service';

@Controller('leaderboard')
@ApiTags('Leaderboard')
export class LeaderboardController {
  constructor(private readonly leaderboardService: LeaderboardService) {}

  @Get()
  @ApiOperation({ summary: 'Xem bảng xếp hạng' })
  @ApiOkResponse({ description: 'Danh sách người chơi được xếp theo Elo.' })
  list() {
    return this.leaderboardService.list();
  }
}
