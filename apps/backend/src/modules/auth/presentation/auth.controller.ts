import {
  Body,
  BadRequestException,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { LoginRequestDto, RegisterRequestDto } from '@caro/shared';
import { AuthService } from '../application/auth.service';
import { AuthGuard } from '../application/auth.guard';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readRequiredString(body: unknown, field: string): string {
  if (!isRecord(body)) {
    throw new BadRequestException('Dữ liệu yêu cầu không hợp lệ.');
  }

  const value = body[field];
  if (typeof value !== 'string' || value.length === 0) {
    throw new BadRequestException('Dữ liệu yêu cầu không hợp lệ.');
  }

  return value;
}

function parseRegisterRequest(body: unknown): RegisterRequestDto {
  return {
    username: readRequiredString(body, 'username'),
    email: readRequiredString(body, 'email'),
    password: readRequiredString(body, 'password'),
  };
}

function parseLoginRequest(body: unknown): LoginRequestDto {
  return {
    email: readRequiredString(body, 'email'),
    password: readRequiredString(body, 'password'),
  };
}

@Controller('auth')
@ApiTags('Authentication')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Tạo tài khoản mới' })
  @ApiCreatedResponse({ description: 'Tạo tài khoản và trả về access token.' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['username', 'email', 'password'],
      properties: {
        username: { type: 'string', example: 'CaroMaster' },
        email: {
          type: 'string',
          format: 'email',
          example: 'player@example.com',
        },
        password: { type: 'string', minLength: 4, example: 'secret123' },
      },
    },
  })
  register(@Body() body: unknown) {
    const input = parseRegisterRequest(body);
    return this.authService.register(
      input.username,
      input.email,
      input.password,
    );
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Đăng nhập' })
  @ApiOkResponse({ description: 'Trả về access token và hồ sơ người chơi.' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: {
          type: 'string',
          format: 'email',
          example: 'player@example.com',
        },
        password: { type: 'string', example: 'secret123' },
      },
    },
  })
  login(@Body() body: unknown) {
    const input = parseLoginRequest(body);
    return this.authService.login(input.email, input.password);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Lấy hồ sơ tài khoản đang đăng nhập' })
  @ApiOkResponse({ description: 'Hồ sơ người chơi hiện tại.' })
  me(@Req() request: { userId: string }) {
    return this.authService.getUserProfile(request.userId);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Đăng xuất và thu hồi phiên hiện tại' })
  @ApiOkResponse({ description: 'Kết quả đăng xuất.' })
  logout(@Headers('authorization') authorization?: string) {
    return this.authService.logout(authorization);
  }
}
