import type {
  ChildChallenge,
  CompletedChallenge,
  WeekChallenges,
} from '@/modules/challenges/domain/entities/child-challenge';
import type { ChildChallengeRepository } from '@/modules/challenges/domain/ports/child-challenge-repository';
import { challengeErrorOf } from '@/modules/challenges/infrastructure/http/challenge-api-error';
import {
  childChallengeFromDto,
  completedChallengeFromDto,
  weekChallengesFromDto,
  type ChildChallengeDto,
  type CompletedChallengeDto,
  type WeekChallengesDto,
} from '@/modules/challenges/infrastructure/http/child-challenge-dto';
import type { HttpClient } from '@/shared/infrastructure/http/http-client';
import { mondayOf, utcDay } from '@/shared/infrastructure/time/calendar-day';

/**
 * The weekly challenges on the API (`/challenges/week`, `/challenges/:id/choose`,
 * `/challenges/:id/complete`), for the signed-in parent's children.
 */
export class HttpChildChallengeRepository implements ChildChallengeRepository {
  /**
   * The week of each challenge read so far: the choose and complete
   * responses leave it out, while `ChildChallenge` carries it.
   */
  private readonly weekStartById = new Map<string, string>();

  constructor(private readonly http: HttpClient) {}

  async findWeek(childId: string, today: string): Promise<WeekChallenges> {
    const query = new URLSearchParams({ childId, today });
    try {
      const week = weekChallengesFromDto(
        await this.http.get<WeekChallengesDto>(`/challenges/week?${query}`),
      );
      week.challenges.forEach(({ id }) => this.weekStartById.set(id, week.weekStart));
      return week;
    } catch (error) {
      throw challengeErrorOf(error);
    }
  }

  async choose(childChallengeId: string): Promise<ChildChallenge> {
    try {
      const chosen = await this.http.post<ChildChallengeDto>(
        `/challenges/${encodeURIComponent(childChallengeId)}/choose`,
      );
      return childChallengeFromDto(chosen, this.weekStartOf(chosen));
    } catch (error) {
      throw challengeErrorOf(error);
    }
  }

  async complete(childChallengeId: string): Promise<CompletedChallenge> {
    try {
      const completed = await this.http.post<CompletedChallengeDto>(
        `/challenges/${encodeURIComponent(childChallengeId)}/complete`,
      );
      return completedChallengeFromDto(completed, this.weekStartOf(completed));
    } catch (error) {
      throw challengeErrorOf(error);
    }
  }

  /**
   * The week `findWeek` read it in. A challenge never read here (the screens
   * always load the week first) falls back to the UTC week it was acted on.
   */
  private weekStartOf(dto: ChildChallengeDto): string {
    const known = this.weekStartById.get(dto.id);
    if (known) {
      return known;
    }
    const actedAt = dto.completedAt ?? dto.chosenAt;
    return mondayOf(utcDay(actedAt === null ? new Date() : new Date(actedAt)));
  }
}
