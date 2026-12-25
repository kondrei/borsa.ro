import { Injectable } from '@nestjs/common';
import type { UserReadPort, UserSummary } from '../../../common/ports/user-read.port.js';
import { AuthMapper } from '../auth.mapper.js';
import { UserRepository } from '../repositories/user.repository.js';

@Injectable()
export class UserReadAdapter implements UserReadPort {
  public constructor(
    private readonly userRepository: UserRepository,
    private readonly authMapper: AuthMapper,
  ) {}

  public async findById(userId: string): Promise<UserSummary | null> {
    const user = await this.userRepository.findById(userId);
    return user ? this.authMapper.toUserSummary(user) : null;
  }

  public async findByEmail(email: string): Promise<UserSummary | null> {
    const user = await this.userRepository.findByEmail(email);
    return user ? this.authMapper.toUserSummary(user) : null;
  }

  public existsById(userId: string): Promise<boolean> {
    return this.userRepository.existsById(userId);
  }
}
