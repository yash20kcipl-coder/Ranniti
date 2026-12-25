import {
  View,
  Keyboard,
  TextInput,
  Pressable,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextInputProps,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import React, { useEffect, useRef, useState } from 'react';
import { rfValue } from '../utils/responsive';
import { FontFamily } from '../utils/typography';
import { useAppTheme } from '../hooks/useAppTheme';
import { useLanguage } from '../languages';
import { MaterialDesignIcons } from './MaterialDesignIcons';

interface MdSearchBarProps extends TextInputProps {
  showFilter?: boolean;
  submitOnly?: boolean;
  onSearch?: (text: string) => void;
  onFilterPress?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
}

const MdSearchBar: React.FC<MdSearchBarProps> = ({
  onFilterPress,
  containerStyle,
  showFilter = true,
  submitOnly = false,
  onSearch,
  onFocus,
  onBlur,
  value,
  onChangeText,
  onSubmitEditing,
  returnKeyType,
  ...rest
}) => {
  const inputRef = useRef<TextInput | any>(null);
  const { theme } = useAppTheme();
  const { t } = useLanguage();
  const [draft, setDraft] = useState(value ?? '');

  // Keep local draft synced when applied value changes externally (e.g. reset / clear)
  useEffect(() => {
    if (submitOnly) {
      setDraft(value ?? '');
    }
  }, [submitOnly, value]);

  const displayedValue = submitOnly ? draft : value;

  // Focus animation shared values
  const focusProgress = useSharedValue(0);

  // Micro-interactions shared values for buttons
  const clearPressed = useSharedValue(1);
  const searchPressed = useSharedValue(1);
  const filterPressed = useSharedValue(1);

  // Handle focus
  const handleFocus = (e: any) => {
    focusProgress.value = withTiming(1, { duration: 250 });
    if (onFocus) onFocus(e);
  };

  // Handle blur
  const handleBlur = (e: any) => {
    focusProgress.value = withTiming(0, { duration: 250 });
    if (onBlur) onBlur(e);
  };

  const handleTextChange = (text: string) => {
    if (submitOnly) {
      setDraft(text);
    } else {
      onChangeText?.(text);
    }
  };

  // Submit handler (used by Search button and keyboard search key)
  const handleSubmit = (e?: any) => {
    Keyboard.dismiss();
    const cleaned = (submitOnly ? draft : (value ?? '')).trim();
    if (submitOnly) {
      setDraft(cleaned);
      onChangeText?.(cleaned);
    }
    onSearch?.(cleaned);
    if (e && onSubmitEditing) onSubmitEditing(e);
  };

  // Clear handler
  const handleClear = () => {
    if (submitOnly) {
      setDraft('');
      inputRef.current?.clear();
      if (value) {
        onChangeText?.('');
        onSearch?.('');
      }
      return;
    }
    onChangeText?.('');
    inputRef.current?.clear();
  };

  // Search input container animated style (glassmorphism & subtle scale-up on focus)
  const containerAnimatedStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      focusProgress.value,
      [0, 1],
      ['rgba(255, 255, 255, 0.12)', 'rgba(255, 255, 255, 0.22)']
    );
    const borderColor = interpolateColor(
      focusProgress.value,
      [0, 1],
      ['rgba(255, 255, 255, 0.12)', 'rgba(255, 255, 255, 0.2)']
    );
    return {
      backgroundColor,
      borderColor,
    };
  });

  // Magnifying glass icon animated style
  const iconAnimatedStyle = useAnimatedStyle(() => {
    const scale = withSpring(focusProgress.value ? 1.1 : 1.0, { damping: 12 });
    const opacity = withTiming(focusProgress.value ? 1.0 : 0.75, { duration: 200 });

    return {
      transform: [{ scale }],
      opacity,
    };
  });

  // Clear button entry/exit transition
  const hasText = Boolean(displayedValue);
  const clearProgress = useSharedValue(0);

  useEffect(() => {
    clearProgress.value = withSpring(hasText ? 1 : 0, { damping: 15 });
  }, [hasText, clearProgress]);

  const clearAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: clearProgress.value,
      transform: [
        { scale: clearProgress.value },
        { translateX: (1 - clearProgress.value) * 10 },
      ],
    };
  });

  // Clear button press animated style
  const clearPressStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: clearPressed.value }],
    };
  });

  const searchAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: searchPressed.value }],
    };
  });

  // Filter button press animated style
  const filterAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: filterPressed.value }],
    };
  });

  return (
    <View style={[styles.searchSection, containerStyle]}>
      <Animated.View style={[styles.searchContainer, containerAnimatedStyle]}>
        {!submitOnly && (
          <Animated.View style={iconAnimatedStyle}>
            <MaterialDesignIcons name="magnify" size={15} color="#FFFFFF" />
          </Animated.View>
        )}
        <TextInput
          value={displayedValue}
          onBlur={handleBlur}
          onFocus={handleFocus}
          ref={inputRef as any}
          cursorColor="#FFFFFF"
          autoCorrect={false}
          returnKeyType={returnKeyType ?? 'search'}
          onSubmitEditing={handleSubmit}
          style={[styles.searchInput, submitOnly && styles.searchInputNoLeadingIcon]}
          onChangeText={handleTextChange}
          placeholderTextColor="rgba(255, 255, 255, 0.85)"
          {...rest}
        />
        <Animated.View style={[clearAnimatedStyle, { marginLeft: 6 }]} pointerEvents={hasText ? 'auto' : 'none'}>
          <Pressable
            onPress={handleClear}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('clearSearch')}
          >
            <Animated.View style={clearPressStyle}>
              <MaterialDesignIcons
                name="close-circle"
                size={15}
                color="rgba(255, 255, 255, 0.8)"
              />
            </Animated.View>
          </Pressable>
        </Animated.View>
      </Animated.View>

      {submitOnly && (
        <Pressable
          onPress={() => handleSubmit()}
          onPressIn={() => {
            searchPressed.value = withSpring(0.94, { damping: 15 });
          }}
          onPressOut={() => {
            searchPressed.value = withSpring(1, { damping: 15 });
          }}
          accessibilityRole="button"
          accessibilityLabel={t('searchButton')}
        >
          <Animated.View style={[styles.searchButton, searchAnimatedStyle]}>
            <MaterialDesignIcons name="magnify" size={18} color={theme.colors.primary || '#1E40AF'} />
          </Animated.View>
        </Pressable>
      )}

      {showFilter && (
        <Pressable
          onPress={onFilterPress}
          accessibilityRole="button"
          accessibilityLabel={t('filter')}
        >
          <Animated.View style={[styles.filterButton, filterAnimatedStyle]}>
            <MaterialDesignIcons name="filter-variant" size={15} color="#FFFFFF" />
          </Animated.View>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  searchSection: {
    gap: 8,
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 15,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 42,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: rfValue(15),
    fontFamily: FontFamily.medium,
    color: '#FFFFFF',
    padding: 0,
  },
  searchInputNoLeadingIcon: {
    marginLeft: 0,
  },
  searchButton: {
    width: 42,
    height: 42,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterButton: {
    width: 42,
    height: 42,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
});

export default MdSearchBar;
