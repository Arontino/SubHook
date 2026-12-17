import { Column, DataType, Model, Table } from 'sequelize-typescript';

export enum SupportTopic {
  Recovery = 'recovery',
  Login = 'login',
  Registration = 'registration',
}

@Table({ tableName: 'support_requests', timestamps: false, underscored: true })
export class SupportRequest extends Model {
  declare id: number;
  @Column(DataType.STRING(254)) declare email: string;
  @Column(DataType.STRING(20)) declare topic: SupportTopic;
  @Column(DataType.STRING(1000)) declare message: string | null;
  @Column(DataType.DATE) declare createdAt: Date;
  @Column(DataType.DATE) declare closedAt: Date | null;
  @Column(DataType.INTEGER) declare closedBy: number | null;
}
