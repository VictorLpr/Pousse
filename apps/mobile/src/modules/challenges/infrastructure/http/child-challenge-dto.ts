import type { Challenge } from '@/modules/challenges/domain/entities/challenge';
import type {
  ChildChallenge,
  ChildChallengeStatus,
  CompletedChallenge,
  WeekChallenges,
} from '@/modules/challenges/domain/entities/child-challenge';
import {
  awardedBadgeFromDto,
  type AwardedBadgeDto,
} from '@/modules/challenges/infrastructure/http/badge-dto';

/**
 * A child's challenge as the API returns it: dates are ISO strings, and its
 * week is not in it (only `GET /challenges/week` carries `weekStart`, once
 * for the three).
 */
export interface ChildChallengeDto {
  readonly id: string;
  readonly status: ChildChallengeStatus;
  readonly chosenAt: string | null;
  readonly completedAt: string | null;
  readonly challenge: Challenge;
}

/** The `GET /challenges/week` response. */
export interface WeekChallengesDto {
  readonly weekStart: string;
  readonly challenges: readonly ChildChallengeDto[];
}

/** The `POST /challenges/:id/complete` response: the challenge and the badges it earned. */
export interface CompletedChallengeDto extends ChildChallengeDto {
  readonly awardedBadges: readonly AwardedBadgeDto[];
}

export function childChallengeFromDto(dto: ChildChallengeDto, weekStart: string): ChildChallenge {
  return {
    id: dto.id,
    status: dto.status,
    weekStart,
    chosenAt: dto.chosenAt === null ? null : new Date(dto.chosenAt),
    completedAt: dto.completedAt === null ? null : new Date(dto.completedAt),
    challenge: dto.challenge,
  };
}

export function weekChallengesFromDto(dto: WeekChallengesDto): WeekChallenges {
  return {
    weekStart: dto.weekStart,
    challenges: dto.challenges.map((challenge) => childChallengeFromDto(challenge, dto.weekStart)),
  };
}

export function completedChallengeFromDto(
  dto: CompletedChallengeDto,
  weekStart: string,
): CompletedChallenge {
  return {
    ...childChallengeFromDto(dto, weekStart),
    awardedBadges: dto.awardedBadges.map(awardedBadgeFromDto),
  };
}
