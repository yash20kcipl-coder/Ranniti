import React, { useEffect, useState } from 'react';
import moment from 'moment';
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Theme } from '../constants/theme';
import { rfValue } from '../utils/responsive';
import { FontFamily } from '../utils/typography';
import { useAppTheme } from '../hooks/useAppTheme';
import { Modal } from './Modal';
import { MaterialDesignIcons } from './MaterialDesignIcons';

interface DateSelectionModalProps {
  visible: boolean;
  onClose: () => void;
  dayType: 'full' | 'half';
  startDate: string;
  endDate: string;
  onSelectDates: (startDateIso: string, endDateIso: string) => void;
  holidays?: any[];
}

export const DateSelectionModal: React.FC<DateSelectionModalProps> = ({
  visible,
  onClose,
  startDate: initialStart,
  onSelectDates,
}) => {
  const { theme, styles } = useAppTheme(getStyles);
  const [selectedStart, setSelectedStart] = useState<string>(
    initialStart || moment().format('YYYY-MM-DD')
  );
  const [currentMonth, setCurrentMonth] = useState(
    initialStart && moment(initialStart).isValid() ? moment(initialStart) : moment()
  );

  useEffect(() => {
    if (!visible) return;
    const valid = initialStart && moment(initialStart).isValid();
    const nextDate = valid ? moment(initialStart) : moment();
    setSelectedStart(nextDate.format('YYYY-MM-DD'));
    setCurrentMonth(nextDate.clone());
  }, [visible, initialStart]);

  const handleDatePress = (dateStr: string) => {
    setSelectedStart(dateStr);
    onSelectDates(dateStr, dateStr);
    onClose();
  };

  const startOfMonth = currentMonth.clone().startOf('month');
  const daysInMonth = currentMonth.daysInMonth();
  const startDayOfWeek = startOfMonth.day();

  const days: (number | null)[] = [];
  for (let i = 0; i < startDayOfWeek; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  const todayStr = moment().format('YYYY-MM-DD');

  return (
    <Modal visible={visible} position="bottom" onDismiss={onClose}>
      <View style={styles.handleWrap}>
        <View style={styles.handle} />
      </View>

      <View style={styles.content}>
        {/* Calendar Header */}
        <View style={styles.monthHeader}>
          <TouchableOpacity
            activeOpacity={0.75}
            accessibilityRole="button"
            onPress={() => setCurrentMonth(currentMonth.clone().subtract(1, 'month'))}
            style={styles.arrowBox}
          >
            <MaterialDesignIcons size={18} color={theme.colors.text} name="chevron-left" />
          </TouchableOpacity>

          <Text style={styles.monthTitle}>{currentMonth.format('MMMM YYYY')}</Text>

          <TouchableOpacity
            activeOpacity={0.75}
            accessibilityRole="button"
            onPress={() => setCurrentMonth(currentMonth.clone().add(1, 'month'))}
            style={styles.arrowBox}
          >
            <MaterialDesignIcons size={18} color={theme.colors.text} name="chevron-right" />
          </TouchableOpacity>
        </View>

        {/* Days of Week */}
        <View style={styles.weekRow}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <Text key={d} style={styles.weekDayText}>
              {d}
            </Text>
          ))}
        </View>

        {/* Grid of Days */}
        <View style={styles.daysGrid}>
          {days.map((dayNum, idx) => {
            if (dayNum === null) {
              return <View key={`empty-${idx}`} style={styles.dayCellWrap} />;
            }
            const dateStr = currentMonth.clone().date(dayNum).format('YYYY-MM-DD');
            const isSelected = dateStr === selectedStart;
            const isToday = dateStr === todayStr;

            return (
              <View key={`day-${dayNum}`} style={styles.dayCellWrap}>
                <TouchableOpacity
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  style={[
                    styles.dayCell,
                    isToday && !isSelected && styles.todayCell,
                    isSelected && styles.selectedCell,
                  ]}
                  onPress={() => handleDatePress(dateStr)}
                >
                  <Text
                    style={[
                      styles.dayText,
                      isToday && !isSelected && styles.todayText,
                      isSelected && styles.selectedText,
                    ]}
                  >
                    {dayNum}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      </View>
    </Modal>
  );
};

const getStyles = (theme: Theme) =>
  StyleSheet.create({
    handleWrap: {
      alignItems: 'center',
      paddingTop: 10,
      paddingBottom: 10,
    },
    handle: {
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.colors.border,
    },
    content: {
      paddingHorizontal: 16,
      paddingBottom: 14,
    },
    monthHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    monthTitle: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(14.5),
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
    },
    arrowBox: {
      width: 36,
      height: 36,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.background,
      justifyContent: 'center',
      alignItems: 'center',
    },
    weekRow: {
      flexDirection: 'row',
      paddingBottom: 8,
      marginBottom: 6,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    weekDayText: {
      width: '14.2857%',
      textAlign: 'center',
      fontFamily: FontFamily.medium,
      fontSize: rfValue(11.5),
      color: theme.colors.textSecondary,
    },
    daysGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    dayCellWrap: {
      width: '14.2857%',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 3,
    },
    dayCell: {
      width: 36,
      height: 36,
      borderRadius: 10,
      justifyContent: 'center',
      alignItems: 'center',
    },
    todayCell: {
      borderWidth: 1,
      borderColor: theme.colors.primary,
    },
    selectedCell: {
      backgroundColor: theme.colors.primary,
    },
    dayText: {
      fontFamily: FontFamily.medium,
      fontSize: rfValue(13),
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
    },
    todayText: {
      fontFamily: FontFamily.bold,
      color: theme.colors.primary,
    },
    selectedText: {
      fontFamily: FontFamily.bold,
      color: '#FFFFFF',
    },
  });

export default DateSelectionModal;
