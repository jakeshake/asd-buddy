import { Platform, useWindowDimensions } from 'react-native';

/** The roomy computer layout. Phones and the installed apps keep the single column. */
export function useWide(): boolean {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= 900;
}
