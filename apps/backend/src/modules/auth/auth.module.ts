import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthController } from './presentation/auth.controller';
import { AuthService } from './application/auth.service';
import { AuthGuard } from './application/auth.guard';
import { AUTH_REPOSITORY } from './domain/auth.repository.port';
import { MongooseAuthRepository } from './infrastructure/mongoose-auth.repository';
import { AuthSession, AuthSessionSchema } from './schemas/auth-session.schema';
import { User, UserSchema } from './schemas/user.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: AuthSession.name, schema: AuthSessionSchema },
    ]),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthGuard,
    {
      provide: AUTH_REPOSITORY,
      useClass: MongooseAuthRepository,
    },
  ],
  exports: [AuthService, AuthGuard],
})
export class AuthModule {}
