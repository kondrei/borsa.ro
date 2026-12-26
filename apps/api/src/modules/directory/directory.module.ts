import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { MediaModule } from '../media/media.module.js';
import { BusinessClaimsController } from './business-claims.controller.js';
import { BusinessClaimsService } from './business-claims.service.js';
import { BusinessesController } from './businesses.controller.js';
import { BusinessesService } from './businesses.service.js';
import { DirectoryMapper } from './directory.mapper.js';
import { BusinessClaimRequestEntity } from './entities/business-claim-request.entity.js';
import { BusinessListingEntity } from './entities/business-listing.entity.js';
import { BusinessTranslationEntity } from './entities/business-translation.entity.js';
import { PlaceEntity } from './entities/place.entity.js';
import { PlacesController } from './places.controller.js';
import { PlacesService } from './places.service.js';
import { BusinessClaimOwnershipPolicy } from './policies/business-claim-ownership.policy.js';
import { BusinessOwnershipPolicy } from './policies/business-ownership.policy.js';
import { BusinessClaimRequestRepository } from './repositories/business-claim-request.repository.js';
import { BusinessListingRepository } from './repositories/business-listing.repository.js';
import { PlaceRepository } from './repositories/place.repository.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PlaceEntity,
      BusinessListingEntity,
      BusinessTranslationEntity,
      BusinessClaimRequestEntity,
    ]),
    AuthModule,
    MediaModule,
  ],
  controllers: [PlacesController, BusinessesController, BusinessClaimsController],
  providers: [
    PlaceRepository,
    BusinessListingRepository,
    BusinessClaimRequestRepository,
    DirectoryMapper,
    BusinessOwnershipPolicy,
    BusinessClaimOwnershipPolicy,
    PlacesService,
    BusinessesService,
    BusinessClaimsService,
  ],
})
export class DirectoryModule {}
