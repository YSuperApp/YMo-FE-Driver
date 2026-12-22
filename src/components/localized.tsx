import { Image as NativeImage } from 'expo-image';
import { type ComponentPropsWithRef, type ComponentRef, forwardRef, type ReactNode } from 'react';
import { ActivityIndicator as NativeActivityIndicator, type AccessibilityProps, Pressable as NativePressable, Text as NativeText, TextInput as NativeTextInput, View as NativeView } from 'react-native';

import { useLanguage } from '@/stores/language';

function accessible<P extends AccessibilityProps>(props: P, t: (text: string) => string): P {
  return {
    ...props,
    accessibilityLabel: props.accessibilityLabel ? t(props.accessibilityLabel) : props.accessibilityLabel,
    accessibilityHint: props.accessibilityHint ? t(props.accessibilityHint) : props.accessibilityHint,
    accessibilityActions: props.accessibilityActions?.map(action => ({ ...action, label: action.label ? t(action.label) : action.label })),
    accessibilityValue: props.accessibilityValue ? { ...props.accessibilityValue, text: props.accessibilityValue.text ? t(props.accessibilityValue.text) : props.accessibilityValue.text } : props.accessibilityValue,
  };
}

function textChildren(children: ReactNode, t: (text: string) => string): ReactNode {
  if (typeof children === 'string') return t(children);
  if (!Array.isArray(children)) return children;
  if (children.every(child => typeof child === 'string' || typeof child === 'number')) return t(children.join(''));
  return children.map(child => textChildren(child, t));
}

// Display labels are translated. Free-form personal data must pass translate={false}.
export const Text = forwardRef<ComponentRef<typeof NativeText>, ComponentPropsWithRef<typeof NativeText> & { translate?: boolean }>(function LocalizedText({ children, translate = true, ...props }, ref) {
  const { t } = useLanguage();
  return <NativeText {...accessible(props, t)} ref={ref}>{translate ? textChildren(children, t) : children}</NativeText>;
});

export const View = forwardRef<ComponentRef<typeof NativeView>, ComponentPropsWithRef<typeof NativeView>>(function LocalizedView(props, ref) {
  const { t } = useLanguage();
  return <NativeView {...accessible(props, t)} ref={ref} />;
});

export const Pressable = forwardRef<ComponentRef<typeof NativePressable>, ComponentPropsWithRef<typeof NativePressable>>(function LocalizedPressable(props, ref) {
  const { t } = useLanguage();
  return <NativePressable {...accessible(props, t)} ref={ref} />;
});

export const TextInput = forwardRef<ComponentRef<typeof NativeTextInput>, ComponentPropsWithRef<typeof NativeTextInput>>(function LocalizedTextInput(props, ref) {
  const { t } = useLanguage();
  return <NativeTextInput {...accessible(props, t)} placeholder={props.placeholder ? t(props.placeholder) : props.placeholder} ref={ref} />;
});

export const Image = forwardRef<ComponentRef<typeof NativeImage>, ComponentPropsWithRef<typeof NativeImage>>(function LocalizedImage(props, ref) {
  const { t } = useLanguage();
  return <NativeImage {...accessible(props, t)} ref={ref} />;
});

export const ActivityIndicator = forwardRef<ComponentRef<typeof NativeActivityIndicator>, ComponentPropsWithRef<typeof NativeActivityIndicator>>(function LocalizedActivityIndicator(props, ref) {
  const { t } = useLanguage();
  return <NativeActivityIndicator {...accessible(props, t)} ref={ref} />;
});
