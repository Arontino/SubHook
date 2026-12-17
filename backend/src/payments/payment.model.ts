import {
  BelongsTo,
  Column,
  DataType,
  Model,
  Table,
} from 'sequelize-typescript';
import { Currency } from '../common/enums/currency.enum.js';
import { Subscription } from '../subscriptions/subscription.model.js';

@Table({ tableName: 'payments', timestamps: false, underscored: true })
export class Payment extends Model {
  declare id: number;
  @Column(DataType.INTEGER) declare subscriptionId: number;
  @Column(DataType.DATEONLY) declare scheduledOn: string;
  @Column(DataType.DATEONLY) declare paidOn: string;
  @Column(DataType.DECIMAL(16, 3)) declare amount: string;
  @Column(DataType.STRING(3)) declare currency: Currency;

  @BelongsTo(() => Subscription, {
    foreignKey: 'subscriptionId',
    constraints: false,
  })
  declare subscription?: Subscription;
}
