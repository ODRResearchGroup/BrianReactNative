import { useRef } from 'react';

export function useRowPress(onPress: () => void, onLongPress?: () => void) {
  const longPressed = useRef(false);

  return {
    onPressIn: () => {
      longPressed.current = false;
    },
    onPress: () => {
      if (!longPressed.current) {
        onPress();
      }
    },
    onLongPress: () => {
      longPressed.current = true;
      onLongPress?.();
    },
  };
}
