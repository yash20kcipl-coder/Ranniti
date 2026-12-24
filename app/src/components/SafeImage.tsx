import {
  Image,
  ImageProps,
  View,
  Text,
  StyleSheet,
  ImageSourcePropType,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { User } from 'lucide-react-native';
import { Skeleton } from './Skeleton';
import React, { useState, useEffect } from 'react';

// Register native optimized local placeholder downloaded via asset build system.
const GeneralPlaceholder = require('../assets/images/image_placeholder.png');

export interface CustomImageProps extends Omit<ImageProps, 'source' | 'src' | 'alt'> {
  uri?: string | null;
  src?: string | null;
  name?: string | null;
  alt?: string | null;
  fallbackText?: string | null;
  placeholderType?: 'avatar' | 'landscape';
  fallbackSource?: ImageSourcePropType;
  showLoader?: boolean;
  containerStyles?: StyleProp<ViewStyle>;
}

/** Shown for every person without a photo; readable on both white and blue screens */
const PROFILE_PLACEHOLDER = { background: '#E2E8F0', icon: '#475569' };

const INITIALS_COLORS = [
  '#1E40AF', // Royal Blue
  '#0D9488', // Teal
  '#7C3AED', // Violet
  '#C026D3', // Fuchsia
  '#D97706', // Amber
  '#2563EB', // Blue
  '#059669', // Emerald
  '#DC2626', // Red
  '#4F46E5', // Indigo
];

const getInitialsBgColor = (name?: string | null): string => {
  if (!name) return '#1E40AF';
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % INITIALS_COLORS.length;
  return INITIALS_COLORS[index];
};

const getInitials = (text?: string | null): string => {
  if (!text) return '';
  const clean = text.trim();
  if (!clean || clean.toLowerCase() === 'na' || clean.toLowerCase() === 'null') return '';
  // Extract ASCII English words so logos always display English text initials
  const englishParts = clean
    .split(/\s+/)
    .map((part) => part.replace(/[^A-Za-z0-9]/g, ''))
    .filter((part) => /[A-Za-z]/.test(part));
  if (englishParts.length >= 2) {
    return (englishParts[0][0] + englishParts[1][0]).toUpperCase();
  }
  if (englishParts.length === 1) {
    return englishParts[0].slice(0, 2).toUpperCase();
  }
  return '';
};

/**
 * High-Fidelity Intelligent Image Handler providing instantaneous graceful fallback 
 * orchestration for null, corrupted, or broken networked media pipelines with smooth
 * Skeleton loading transitions. People (placeholderType "avatar") get one shared profile icon;
 * other images, such as party logos, get their name initials.
 */
export const SafeImage: React.FC<CustomImageProps> = ({
  uri,
  src,
  name,
  alt,
  fallbackText,
  placeholderType = 'landscape',
  fallbackSource,
  showLoader = false,
  style,
  containerStyles,
  ...rest
}) => {
  const activeUri = uri || src;
  const isRemote = Boolean(activeUri && typeof activeUri === 'string' && activeUri.trim() !== '');

  const [loading, setLoading] = useState(isRemote);
  const [error, setError] = useState(false);

  useEffect(() => {
    setLoading(Boolean(activeUri && typeof activeUri === 'string' && activeUri.trim() !== ''));
    setError(false);
  }, [activeUri]);

  // Resolve static asset backup
  const resolvedFallback = fallbackSource || GeneralPlaceholder;

  // Core URI normalization logic (checks empty string and null explicitly)
  const sourceUri = isRemote ? { uri: activeUri!.trim() } : resolvedFallback;

  // Resolve border radius to match container or placeholder type
  const flatStyle = StyleSheet.flatten([style, containerStyles]);
  const inheritedRadius = flatStyle?.borderRadius;
  const skeletonRadius = typeof inheritedRadius === 'number'
    ? inheritedRadius
    : (placeholderType === 'avatar' ? 9999 : 0);

  const isAvatar = placeholderType === 'avatar';

  // Initials for logos (always prefer English text across name/fallbackText/alt)
  const initialsName = name || fallbackText || alt;
  const initials = name
    ? getInitials(name) || getInitials(fallbackText) || getInitials(alt)
    : '';
  const initialsBgColor = getInitialsBgColor(initialsName);

  const dimension =
    typeof flatStyle?.width === 'number'
      ? flatStyle.width
      : typeof flatStyle?.height === 'number'
        ? flatStyle.height
        : 48;
  const fontSize = Math.max(12, Math.round(dimension * 0.38));

  const isMissing = !isRemote || error;
  const showProfileFallback = isMissing && isAvatar && !fallbackSource;
  const showInitialsFallback = isMissing && !isAvatar && initials.length > 0;

  return (
    <View style={[styles.container, style as any, containerStyles]}>
      {showProfileFallback ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.fallback,
            { backgroundColor: PROFILE_PLACEHOLDER.background, borderRadius: skeletonRadius },
          ]}
        >
          <User {...({ size: Math.round(dimension * 0.55), color: PROFILE_PLACEHOLDER.icon, fill: PROFILE_PLACEHOLDER.icon } as any)} />
        </View>
      ) : showInitialsFallback ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.fallback,
            { backgroundColor: initialsBgColor, borderRadius: skeletonRadius },
          ]}
        >
          <Text
            style={[styles.initialsText, { fontSize }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {initials}
          </Text>
        </View>
      ) : (
        <Image
          {...rest}
          onLoadStart={() => {
            if (isRemote) setLoading(true);
          }}
          onLoad={() => setLoading(false)}
          onLoadEnd={() => setLoading(false)}
          source={error ? resolvedFallback : sourceUri}
          style={[StyleSheet.absoluteFill, style as any]}
          onError={() => {
            setLoading(false);
            setError(true);
          }}
        />
      )}

      {loading && !error && (
        <Skeleton
          style={StyleSheet.absoluteFill}
          borderRadius={skeletonRadius}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: '#F3F4F6', // Standard soft fallback base
  },
  fallback: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  initialsText: {
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
