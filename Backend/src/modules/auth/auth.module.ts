import { container } from '../../core/di/container';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthRepository } from './auth.repository';
import { authRoutes } from './auth.routes';
export { AuthController, AuthService, AuthRepository, authRoutes };
export function registerAuthModule(): void {
  container.registerSingleton(AuthRepository);
}
