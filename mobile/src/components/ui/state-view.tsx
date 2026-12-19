import { View } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { space } from '@/theme/tokens'
import { Icon, type IconName } from './icon'
import { Txt } from './text'
import { Button } from './button'

/** Empty / error / offline states: illustration, one sentence, one action. Never a blank screen. */
export function StateView({ icon = 'lantern', title, body, action, onAction }: { icon?: IconName; title: string; body?: string; action?: string; onAction?: () => void }) {
  return (
    <Animated.View entering={FadeInDown.springify().damping(24)} style={{ alignItems: 'center', justifyContent: 'center', padding: space.xxxl, gap: space.md }}>
      <View style={{ opacity: 0.95 }}>
        <Icon name={icon} size={72} />
      </View>
      <Txt variant="subheading" weight="bold" center>
        {title}
      </Txt>
      {body ? (
        <Txt variant="callout" tone="muted" center style={{ maxWidth: 320 }}>
          {body}
        </Txt>
      ) : null}
      {action && onAction ? <Button label={action} onPress={onAction} kind="secondary" size="sm" style={{ marginTop: space.sm }} /> : null}
    </Animated.View>
  )
}
