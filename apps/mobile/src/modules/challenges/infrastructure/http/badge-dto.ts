import type { AwardedBadge, Badge } from '@/modules/challenges/domain/entities/badge';

/** A badge as `/challenges/badges` and `awardedBadges` return it: `awardedAt` is an ISO string. */
export interface BadgeDto {
  readonly code: string;
  readonly label: string;
  readonly description: string | null;
  readonly awardedAt: string | null;
}

/** A badge in an `awardedBadges` list: the action just earned it, so it has a date. */
export interface AwardedBadgeDto extends BadgeDto {
  readonly awardedAt: string;
}

export function badgeFromDto(dto: BadgeDto): Badge {
  return {
    code: dto.code,
    label: dto.label,
    description: dto.description,
    awardedAt: dto.awardedAt === null ? null : new Date(dto.awardedAt),
  };
}

export function awardedBadgeFromDto(dto: AwardedBadgeDto): AwardedBadge {
  return { ...badgeFromDto(dto), awardedAt: new Date(dto.awardedAt) };
}
