import { User } from '../../types';

export interface IUserRepository {
  getUser(id: string): Promise<User | null>;
  saveUser(user: User): Promise<void>;
}
