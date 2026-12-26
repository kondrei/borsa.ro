import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/index.js';
import { type SearchQuery, SearchQuerySchema, type SearchResponse } from './search.dto.js';
import { SearchService } from './search.service.js';

@ApiTags('search')
@Controller('search')
export class SearchController {
  public constructor(private readonly searchService: SearchService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary:
      'Unified Romanian full-text search across published articles, directory listings, and events',
  })
  public search(@Query({ schema: SearchQuerySchema }) query: SearchQuery): Promise<SearchResponse> {
    return this.searchService.search(query);
  }
}
