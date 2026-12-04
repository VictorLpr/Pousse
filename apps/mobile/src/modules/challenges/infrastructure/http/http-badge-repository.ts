import type { Badge } from '@/modules/challenges/domain/entities/badge';
import type { BadgeRepository } from '@/modules/challenges/domain/ports/badge-repository';
import { badgeFromDto, type BadgeDto } from '@/modules/challenges/infrastructure/http/badge-dto';
import { challengeErrorOf } from '@/modules/challenges/infrastructure/http/challenge-api-error';
import type { HttpClient } from '@/shared/infrastructure/http/http-client';

/** The badge catalog on the API (`GET /challenges/badges`), with the child's awards. */
export class HttpBadgeRepository implements BadgeRepository {
  constructor(private readonly http: HttpClient) {}

  async findByChildId(childId: string): Promise<Badge[]> {
    const query = new URLSearchParams({ childId });
    try {
      const badges = await this.http.get<BadgeDto[]>(`/challenges/badges?${query}`);
      return badges.map(badgeFromDto);
    } catch (error) {
      throw challengeErrorOf(error);
    }
  }
}
