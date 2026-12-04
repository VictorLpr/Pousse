import { Bird, Cat, Dog, Fish, Rabbit, Turtle, type LucideIcon } from 'lucide-react-native';

import {
  CHILD_AVATARS,
  type Child,
  type ChildAvatar as ChildAvatarCode,
} from '@/modules/auth/domain/entities/child';
import { avatarLabel, childInitial } from '@/modules/auth/ui/format/child';
import { Avatar } from '@/shared/ui/components/avatar';
import { colors } from '@/shared/ui/theme';

const AVATAR_ICONS: Record<ChildAvatarCode, LucideIcon> = {
  cat: Cat,
  dog: Dog,
  rabbit: Rabbit,
  bird: Bird,
  fish: Fish,
  turtle: Turtle,
};

/** A code the API stored but this app doesn't know shows the initial. */
export function knownAvatar(avatar: string | null): ChildAvatarCode | null {
  return CHILD_AVATARS.find((code) => code === avatar) ?? null;
}

interface AvatarIconProps {
  avatar: ChildAvatarCode;
  size: number;
}

/** The drawing of a built-in avatar, without its circle. */
export function AvatarIcon({ avatar, size }: AvatarIconProps) {
  const Icon = AVATAR_ICONS[avatar];
  return <Icon size={size} color={colors.ink} strokeWidth={1.7} />;
}

interface ChildAvatarProps {
  child: Pick<Child, 'firstName' | 'avatar'>;
  size?: number;
}

/** The child's built-in avatar, or their initial when they have none. */
export function ChildAvatar({ child, size = 52 }: ChildAvatarProps) {
  const avatar = knownAvatar(child.avatar);
  const initial = childInitial(child.firstName);
  if (!avatar) {
    return <Avatar initial={initial} size={size} />;
  }
  return (
    <Avatar
      initial={initial}
      size={size}
      icon={<AvatarIcon avatar={avatar} size={size * 0.5} />}
      label={`Avatar de ${child.firstName} : ${avatarLabel(avatar).toLowerCase()}`}
    />
  );
}
