import {
  Column,
  DataType,
  DefaultScope,
  Model,
  Table,
} from 'sequelize-typescript';
import { Role } from '../common/enums/role.enum.js';

@DefaultScope(() => ({ attributes: { exclude: ['passwordHash', 'resetDigest', 'resetExpiresAt'] } }))
@Table({ tableName: 'users', timestamps: false, underscored: true })
export class User extends Model {
  declare id: number;
  @Column(DataType.STRING(254)) declare email: string;
  @Column(DataType.TEXT) declare passwordHash: string;
  @Column(DataType.STRING) declare role: Role;
  @Column(DataType.DATE) declare blockedAt: Date | null;
  @Column(DataType.DATE) declare createdAt: Date | null;
  @Column(DataType.INTEGER) declare sessionVersion: number;
  @Column(DataType.TEXT) declare resetDigest: string | null;
  @Column(DataType.DATE) declare resetExpiresAt: Date | null;
}
