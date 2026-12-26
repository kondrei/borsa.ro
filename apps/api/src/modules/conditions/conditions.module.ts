import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConditionsController } from './conditions.controller.js';
import { ConditionsMapper } from './conditions.mapper.js';
import { ConditionsScheduler } from './conditions.scheduler.js';
import { ConditionsService } from './conditions.service.js';
import { ConditionSnapshotEntity } from './entities/condition-snapshot.entity.js';
import { ConditionSnapshotRepository } from './repositories/condition-snapshot.repository.js';
import { ConditionFetcherRegistry } from './strategies/condition-fetcher.registry.js';
import {
  CONDITION_FETCHER_STRATEGIES,
  type ConditionFetcherStrategy,
} from './strategies/condition-fetcher.strategy.js';
import { PrislopRoadConditionStrategy } from './strategies/prislop-road-condition.strategy.js';
import { SnowConditionStrategy } from './strategies/snow-condition.strategy.js';
import { WeatherConditionStrategy } from './strategies/weather-condition.strategy.js';

@Module({
  imports: [TypeOrmModule.forFeature([ConditionSnapshotEntity])],
  controllers: [ConditionsController],
  providers: [
    ConditionSnapshotRepository,
    ConditionsMapper,
    WeatherConditionStrategy,
    SnowConditionStrategy,
    PrislopRoadConditionStrategy,
    {
      provide: CONDITION_FETCHER_STRATEGIES,
      useFactory: (
        weather: WeatherConditionStrategy,
        snow: SnowConditionStrategy,
        prislopRoad: PrislopRoadConditionStrategy,
      ): readonly ConditionFetcherStrategy[] => [weather, snow, prislopRoad],
      inject: [WeatherConditionStrategy, SnowConditionStrategy, PrislopRoadConditionStrategy],
    },
    ConditionFetcherRegistry,
    ConditionsService,
    ConditionsScheduler,
  ],
  exports: [ConditionsService, ConditionFetcherRegistry],
})
export class ConditionsModule {}
