import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useLanguage } from '../../../languages';
import { Theme, darkColors } from '../../../constants/theme';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { getShadow } from '../../../utils/shadow';
import { rfValue } from '../../../utils/responsive';
import { FontFamily } from '../../../utils/typography';
import { BoothSelectModal, BoothOption } from '../../../components/BoothSelectModal';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';

interface DashboardBoothFilterProps {
  booths: BoothOption[];
  totalBooths?: number;
  selectedBoothId: string;
  onSelectBooth: (boothId: string) => void;
  onOpen?: () => void;
  loading?: boolean;
  embedded?: boolean;
  variant?: 'card' | 'embedded' | 'header' | 'hero-text' | 'light-pill';
}

export const DashboardBoothFilter: React.FC<DashboardBoothFilterProps> = ({
  booths,
  totalBooths,
  selectedBoothId,
  onSelectBooth,
  onOpen,
  loading = false,
  embedded = false,
  variant = embedded ? 'embedded' : 'card',
}) => {
  const displayCount = totalBooths ?? booths.length;
  const isHeader = variant === 'header';
  const isHeroText = variant === 'hero-text';
  const isLightPill = variant === 'light-pill';
  const { t } = useLanguage();
  const { theme, styles } = useAppTheme(createStyles);
  const isDark = theme.colors.background === darkColors.background;
  const [modalVisible, setModalVisible] = useState(false);

  const selectedBooth = useMemo(
    () => booths.find((b) => b.id === selectedBoothId) || null,
    [booths, selectedBoothId]
  );

  const handleOpen = useCallback(() => {
    setModalVisible(true);
    if (onOpen) {
      requestAnimationFrame(() => onOpen());
    }
  }, [onOpen]);

  const handleDismiss = useCallback(() => {
    setModalVisible(false);
  }, []);

  const handleSelectBooth = useCallback(
    (booth: BoothOption | null) => {
      onSelectBooth(booth ? booth.id : '');
    },
    [onSelectBooth]
  );

  const primaryCol = theme.colors.primary;
  const borderCol = theme.colors.border || '#E2E8F0';

  return (
    <>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={handleOpen}
        style={
          isHeroText
            ? styles.heroTextBtn
            : isLightPill
              ? styles.lightPillBtn
              : isHeader
                ? styles.headerBar
                : variant === 'embedded'
                  ? styles.embeddedRow
                  : styles.card
        }
      >
        {isHeroText ? (
          <View style={styles.heroTextRow}>
            <Text style={styles.heroTextTitle} numberOfLines={1}>
              {selectedBooth ? `#${selectedBooth.boothNumber} ${selectedBooth.name}` : t('allAssignedBooths')}
            </Text>
            <Text style={styles.heroTextCount}>({displayCount})</Text>
            <MaterialDesignIcons name="chevron-down" size={18} color="#FFFFFF" />
          </View>
        ) : isLightPill ? (
          <View style={styles.lightPillRow}>
            <View style={styles.lightPillTextWrap}>
              <Text style={styles.lightPillSub} numberOfLines={1}>
                {displayCount} {t('booths')}
              </Text>
              <Text style={styles.lightPillTitle} numberOfLines={1}>
                {selectedBooth ? `#${selectedBooth.boothNumber} ${selectedBooth.name}` : t('allAssignedBooths')}
              </Text>
            </View>
            <MaterialDesignIcons name="chevron-down" size={18} color="#1E3A8A" />
          </View>
        ) : isHeader ? (
          <View style={styles.compactRow}>
            <MaterialDesignIcons
              name="office-building-marker"
              size={15}
              color="#FFFFFF"
            />
            <Text style={styles.compactLabel} numberOfLines={1}>
              {selectedBooth
                ? `#${selectedBooth.boothNumber} • ${selectedBooth.name}`
                : `${t('allAssignedBooths')} (${displayCount})`}
            </Text>
          </View>
        ) : (
          <>
            <View
              style={[
                styles.badgeBox,
                {
                  backgroundColor: selectedBooth
                    ? primaryCol + '18'
                    : isDark
                      ? '#1E293B'
                      : '#F1F5F9',
                  borderColor: selectedBooth ? primaryCol + '35' : borderCol,
                },
              ]}
            >
              {loading ? (
                <ActivityIndicator size="small" color={primaryCol} />
              ) : selectedBooth ? (
                <Text style={[styles.badgeNumber, { color: primaryCol }]} numberOfLines={1}>
                  #{selectedBooth.boothNumber}
                </Text>
              ) : (
                <MaterialDesignIcons
                  name="office-building-marker"
                  size={20}
                  color={primaryCol}
                />
              )}
            </View>

            <View style={styles.infoCol}>
              <Text style={styles.microLabel} numberOfLines={1}>
                {t('filterByBooth')}
              </Text>
              <Text style={styles.titleText} numberOfLines={1}>
                {selectedBooth ? selectedBooth.name : t('allAssignedBooths')}
              </Text>
              <Text style={styles.subText} numberOfLines={1}>
                {selectedBooth
                  ? `${t('booth')} #${selectedBooth.boothNumber}`
                  : `${booths.length} ${t('assignedBooths')}`}
              </Text>
            </View>
          </>
        )}

        {(isHeroText || isLightPill) ? null : isHeader ? (
          <View style={styles.rightRow}>
            {Boolean(selectedBoothId) && (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => onSelectBooth('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={styles.headerClearBtn}
              >
                <MaterialDesignIcons name="close" size={13} color="#FFFFFF" />
              </TouchableOpacity>
            )}
            <MaterialDesignIcons name="chevron-down" size={16} color="rgba(255,255,255,0.85)" />
          </View>
        ) : (
          <View style={styles.rightRow}>
            {Boolean(selectedBoothId) && (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => onSelectBooth('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={[
                  styles.clearBtn,
                  { backgroundColor: isDark ? '#334155' : '#F1F5F9' },
                ]}
              >
                <MaterialDesignIcons
                  name="close"
                  size={14}
                  color={theme.colors.textSecondary}
                />
              </TouchableOpacity>
            )}
            <View
              style={[
                styles.chevronPill,
                {
                  backgroundColor: primaryCol + '14',
                  borderColor: primaryCol + '30',
                },
              ]}
            >
              <MaterialDesignIcons
                name="chevron-down"
                size={16}
                color={primaryCol}
              />
            </View>
          </View>
        )}
      </TouchableOpacity>

      <BoothSelectModal
        visible={modalVisible}
        onDismiss={handleDismiss}
        booths={booths}
        singleSelect
        showAllOption
        totalCount={displayCount}
        selectedBoothId={selectedBoothId}
        loading={loading}
        onSelectBooth={handleSelectBooth}
      />
    </>
  );
};

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: theme.colors.surface,
      borderRadius: 12,
      borderWidth: 0.5,
      borderColor: theme.colors.cardBorder || theme.colors.border,
      paddingHorizontal: 14,
      paddingVertical: 12,
      ...getShadow(2, theme.colors.shadowColor, 0.05),
    },
    embeddedRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingTop: 12,
    },
    headerBar: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 6,
      paddingHorizontal: 11,
      paddingVertical: 9,
      borderRadius: 10,
      backgroundColor: 'rgba(255, 255, 255, 0.14)',
      borderWidth: 0.5,
      borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    headerClearBtn: {
      width: 20,
      height: 20,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
    },
    compactRow: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      minWidth: 0,
    },
    compactLabel: {
      flex: 1,
      fontFamily: FontFamily.bold,
      fontSize: rfValue(12),
      color: '#FFFFFF',
    },
    badgeBox: {
      width: 44,
      height: 44,
      borderRadius: 10,
      borderWidth: 0.5,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeNumber: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(13),
    },
    infoCol: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    microLabel: {
      fontFamily: FontFamily.medium,
      fontSize: rfValue(11),
      color: theme.colors.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    titleText: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(13.5),
      color: theme.colors.text,
    },
    subText: {
      fontFamily: FontFamily.body,
      fontSize: rfValue(11),
      color: theme.colors.textSecondary,
    },
    rightRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    clearBtn: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chevronPill: {
      width: 32,
      height: 32,
      borderRadius: 10,
      borderWidth: 0.5,
      alignItems: 'center',
      justifyContent: 'center',
    },
    heroTextBtn: {
      flex: 1,
      justifyContent: 'center',
    },
    heroTextRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    heroTextTitle: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(13),
      color: '#FFFFFF',
      flexShrink: 1,
    },
    heroTextCount: {
      fontFamily: FontFamily.medium,
      fontSize: rfValue(11),
      color: 'rgba(255, 255, 255, 0.75)',
    },
    lightPillBtn: {
      flex: 1,
      backgroundColor: '#F8FAFC',
      borderWidth: 0.5,
      borderColor: '#E2E8F0',
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 10,
    },
    lightPillRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    lightPillTextWrap: {
      flex: 1,
      gap: 1,
      minWidth: 0,
    },
    lightPillSub: {
      fontFamily: FontFamily.medium,
      fontSize: rfValue(11),
      color: '#64748B',
    },
    lightPillTitle: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(12.5),
      color: '#0F172A',
    },
  });
