import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ListRenderItem,
} from 'react-native';
import { useDispatch } from 'react-redux';
import toast from '../../../utils/toast';
import {
  fetchMobileWhatsAppTemplatesAction,
  MobileWhatsAppTemplate,
  MobileWhatsAppTemplatesData,
  WhatsAppButton,
} from '../../../store/actions/mobileElection';
import { Theme } from '../../../constants/theme';
import { useLanguage } from '../../../languages';
import { Modal } from '../../../components/Modal';
import { AppDispatch } from '../../../store/store';
import { rfValue } from '../../../utils/responsive';
import { Voter } from '../../../store/reducers/voters';
import { FontFamily } from '../../../utils/typography';
import { Skeleton } from '../../../components/Skeleton';
import { useAppTheme } from '../../../hooks/useAppTheme';
import React, { useEffect, useState, useCallback } from 'react';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { logVolunteerInteractionAction } from '../../../store/actions/voters';
import { openWhatsAppChat, openSmsComposer } from '../../../utils/linkingUtils';

export interface WhatsAppTemplatePickerModalProps {
  visible: boolean;
  onClose: () => void;
  voter: Voter | null;
  onSuccess?: () => void;
  initialChannel?: MessageChannel;
}

export type MessageChannel = 'whatsapp' | 'sms';

export interface ElectionContext {
  id?: string | null;
  name?: string | null;
  electionDate?: string | null;
}

export interface CampaignContext {
  candidateName?: string | null;
  partyName?: string | null;
}

/**
 * Replaces dynamic variables {{1}}, {{2}}, {{voterName}}, etc. with voter & election context
 */
function interpolateTemplateBody(
  bodyText: string,
  voter: Voter,
  election?: ElectionContext | null,
  campaign?: CampaignContext | null,
  lang?: string
): string {
  const voterName =
    (lang === 'hi' ? (voter.hindiName || voter.name) : (voter.englishName || voter.name)) ||
    voter.name ||
    'मतदाता';
  const boothDisplay = voter.boothName || (voter.boothNo ? `बूथ #${voter.boothNo}` : 'मतदान केंद्र');
  const sectionDisplay = voter.sectionNo
    ? String(voter.sectionNo)
    : voter.wardNo
      ? String(voter.wardNo)
      : '1';
  const serialDisplay = voter.serialNo ? String(voter.serialNo) : '-';
  const pollingDateDisplay = election?.electionDate ? election.electionDate : 'मतदान दिवस';
  const candidateDisplay = campaign?.candidateName || 'रणनीति टीम';
  const partyDisplay = campaign?.partyName || '';

  let text = bodyText || '';

  // Numbered variables {{1}}, {{2}}, {{3}}, {{4}}, {{5}}
  text = text.replace(/\{\{1\}\}/g, voterName);
  text = text.replace(/\{\{2\}\}/g, boothDisplay);
  text = text.replace(/\{\{3\}\}/g, sectionDisplay);
  text = text.replace(/\{\{4\}\}/g, serialDisplay);
  text = text.replace(/\{\{5\}\}/g, pollingDateDisplay);

  // Named variables (supports both snake_case and camelCase)
  text = text.replace(/\{\{voter_?name\}\}/gi, voterName);
  text = text.replace(/\{\{name\}\}/gi, voterName);
  text = text.replace(/\{\{booth_?name\}\}/gi, boothDisplay);
  text = text.replace(/\{\{booth_?no\}\}/gi, voter.boothNo ? String(voter.boothNo) : boothDisplay);
  text = text.replace(/\{\{serial_?no\}\}/gi, serialDisplay);
  text = text.replace(/\{\{part_?no\}\}/gi, sectionDisplay);
  text = text.replace(/\{\{section_?no\}\}/gi, sectionDisplay);
  text = text.replace(/\{\{polling_?date\}\}/gi, pollingDateDisplay);
  text = text.replace(/\{\{candidate_?name\}\}/gi, candidateDisplay);
  text = text.replace(/\{\{party_?name\}\}/gi, partyDisplay);
  text = text.replace(/\{\{epic_?no\}\}/gi, voter.epicNo || '-');
  text = text.replace(/\{\{booth_?address\}\}/gi, voter.address || voter.fullAddress || boothDisplay);
  text = text.replace(/\{\{worker_?name\}\}/gi, candidateDisplay);
  text = text.replace(/\{\{pending_?count\}\}/gi, '0');

  return text;
}

function buildFullWhatsAppMessage(
  template: MobileWhatsAppTemplate,
  voter: Voter,
  election?: ElectionContext | null,
  campaign?: CampaignContext | null
): string {
  const body = interpolateTemplateBody(
    template.bodyText,
    voter,
    election,
    campaign,
    template.language
  );
  const parts: string[] = [];

  if (template.headerType === 'TEXT' && template.headerContent) {
    parts.push(`*${template.headerContent.trim()}*\n`);
  }

  parts.push(body.trim());

  if (template.footerText) {
    parts.push(`\n_${template.footerText.trim()}_`);
  }

  return parts.join('\n');
}

function buildFullSmsMessage(
  template: MobileWhatsAppTemplate,
  voter: Voter,
  election?: ElectionContext | null,
  campaign?: CampaignContext | null
): string {
  const body = interpolateTemplateBody(
    template.bodyText,
    voter,
    election,
    campaign,
    template.language
  );
  const parts: string[] = [];

  if (template.headerType === 'TEXT' && template.headerContent) {
    parts.push(`${template.headerContent.trim()}\n`);
  }

  parts.push(body.trim());

  if (template.footerText) {
    parts.push(`\n- ${template.footerText.trim()}`);
  }

  if (template.buttons && template.buttons.length > 0) {
    const urlBtns = template.buttons.filter(
      (b: WhatsAppButton): b is WhatsAppButton & { url: string } => Boolean(b.url)
    );
    if (urlBtns.length > 0) {
      parts.push('\n' + urlBtns.map((b) => `${b.text || 'Link'}: ${b.url}`).join('\n'));
    }
  }

  return parts.join('\n');
}

export const WhatsAppTemplatePickerModal: React.FC<WhatsAppTemplatePickerModalProps> = ({
  visible,
  onClose,
  voter,
  onSuccess,
  initialChannel = 'whatsapp',
}) => {
  const { t } = useLanguage();
  const dispatch = useDispatch<AppDispatch>();
  const { theme, styles } = useAppTheme(templateModalStyles);

  const [loading, setLoading] = useState<boolean>(false);
  const [data, setData] = useState<MobileWhatsAppTemplatesData | null>(null);
  const activeChannel: MessageChannel = initialChannel;

  useEffect(() => {
    if (visible) {
      setLoading(true);
      dispatch(fetchMobileWhatsAppTemplatesAction())
        .then((res) => {
          if (res) {
            setData(res);
          }
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [visible, dispatch]);

  const templates: MobileWhatsAppTemplate[] = data?.templates || [];

  const handleSendTemplate = useCallback(
    (template: MobileWhatsAppTemplate, channel: MessageChannel = 'whatsapp') => {
      if (!voter) return;

      const targetMobile = voter.mobile || voter.mobileNo || '';
      if (!targetMobile) {
        toast.error('Voter has no mobile number recorded');
        return;
      }

      dispatch(
        logVolunteerInteractionAction({
          voterId: voter.id,
          boothId: voter.boothId,
          activityType: channel,
          metadata: {
            templateId: template.id,
            templateName: template.name,
            category: template.category,
            language: template.language,
            channel,
          },
        })
      );

      if (channel === 'whatsapp') {
        const fullMessage = buildFullWhatsAppMessage(
          template,
          voter,
          data?.election,
          data?.campaign
        );
        openWhatsAppChat(targetMobile, fullMessage);
        toast.success(t('whatsAppSentSuccess'));
      } else {
        const fullSmsMessage = buildFullSmsMessage(
          template,
          voter,
          data?.election,
          data?.campaign
        );
        openSmsComposer(targetMobile, fullSmsMessage);
        toast.success(t('smsSentSuccess'));
      }

      onClose();
      if (onSuccess) onSuccess();
    },
    [voter, data, dispatch, t, onClose, onSuccess]
  );

  const renderTemplateItem: ListRenderItem<MobileWhatsAppTemplate> = useCallback(
    ({ item, index }) => {
      if (!voter) return null;

      const isLast = index === templates.length - 1;
      const isWhatsApp = activeChannel === 'whatsapp';
      const friendlyName = item.name
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

      const interpolatedBody = interpolateTemplateBody(
        item.bodyText,
        voter,
        data?.election,
        data?.campaign,
        item.language
      );

      const fullSmsMessage = buildFullSmsMessage(
        item,
        voter,
        data?.election,
        data?.campaign
      );

      return (
        <View
          style={[
            styles.templateRow,
            {
              borderBottomWidth: isLast ? 0 : 1,
              borderBottomColor: theme.colors.border,
            },
          ]}
        >
          <Text style={[styles.templateName, { color: theme.colors.text }]} numberOfLines={1}>
            {friendlyName}
          </Text>

          <View style={[styles.previewBox, { backgroundColor: theme.colors.inputBackground }]}>
            {isWhatsApp ? (
              <>
                {item.headerType === 'TEXT' && item.headerContent ? (
                  <Text style={[styles.previewHeader, { color: theme.colors.text }]}>
                    {item.headerContent}
                  </Text>
                ) : null}

                <Text style={[styles.previewBody, { color: theme.colors.text }]}>
                  {interpolatedBody}
                </Text>

                {item.footerText ? (
                  <Text style={[styles.previewFooter, { color: theme.colors.textSecondary }]}>
                    {item.footerText}
                  </Text>
                ) : null}

                {item.buttons && item.buttons.length > 0 ? (
                  <View style={styles.buttonsRow}>
                    {item.buttons.map((btn: WhatsAppButton, idx: number) => (
                      <View
                        key={idx}
                        style={[styles.buttonChip, { backgroundColor: theme.colors.surface }]}
                      >
                        <Text style={[styles.buttonChipText, { color: theme.colors.primary }]}>
                          {btn.text || btn.url || t('quickReply')}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </>
            ) : (
              <Text style={[styles.previewBody, { color: theme.colors.text }]}>
                {fullSmsMessage}
              </Text>
            )}
          </View>

          <View style={styles.actionButtonsRow}>
            {isWhatsApp ? (
              <>
                <TouchableOpacity
                  style={[styles.actionButton, styles.whatsappButton, styles.primaryFlex]}
                  activeOpacity={0.8}
                  onPress={() => handleSendTemplate(item, 'whatsapp')}
                >
                  <MaterialDesignIcons name="whatsapp" size={16} color="#FFFFFF" />
                  <Text style={styles.actionButtonText}>{t('sendViaWhatsApp')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    { backgroundColor: theme.colors.inputBackground, flex: 1 },
                  ]}
                  activeOpacity={0.8}
                  onPress={() => handleSendTemplate(item, 'sms')}
                >
                  <MaterialDesignIcons name="message-text-outline" size={15} color="#7E22CE" />
                  <Text style={[styles.secondaryButtonText, { color: '#7E22CE' }]}>
                    {t('sms')}
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  style={[styles.actionButton, styles.smsButton, styles.primaryFlex]}
                  activeOpacity={0.8}
                  onPress={() => handleSendTemplate(item, 'sms')}
                >
                  <MaterialDesignIcons name="message-text-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.actionButtonText}>{t('sendViaSms')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    { backgroundColor: theme.colors.inputBackground, flex: 1 },
                  ]}
                  activeOpacity={0.8}
                  onPress={() => handleSendTemplate(item, 'whatsapp')}
                >
                  <MaterialDesignIcons name="whatsapp" size={15} color="#15803D" />
                  <Text style={[styles.secondaryButtonText, { color: '#15803D' }]}>
                    {t('whatsApp')}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      );
    },
    [voter, templates.length, activeChannel, data, theme, styles, t, handleSendTemplate]
  );

  return (
    <Modal visible={visible} position="bottom" onDismiss={onClose}>
      <View style={styles.sheetHandleWrap}>
        <View style={[styles.sheetHandle, { backgroundColor: theme.colors.border }]} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <Skeleton width="100%" height={116} borderRadius={10} />
          <Skeleton width="100%" height={116} borderRadius={10} />
        </View>
      ) : templates.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            {t('noTemplatesFound')}
          </Text>
        </View>
      ) : (
        <FlatList
          data={templates}
          keyExtractor={(item) => item.id}
          renderItem={renderTemplateItem}
          removeClippedSubviews={false}
          showsVerticalScrollIndicator={false}
          style={styles.flatList}
          contentContainerStyle={styles.listContent}
        />
      )}
    </Modal>
  );
};

const templateModalStyles = (_theme: Theme) =>
  StyleSheet.create({
    sheetHandleWrap: {
      alignItems: 'center',
      paddingTop: 10,
      paddingBottom: 6,
    },
    sheetHandle: {
      width: 36,
      height: 4,
      borderRadius: 2,
    },
    flatList: {
      flexGrow: 0,
    },
    listContent: {
      paddingBottom: 12,
    },
    templateRow: {
      paddingHorizontal: 16,
      paddingVertical: 14,
      gap: 9,
    },
    templateName: {
      fontSize: rfValue(13.5),
      fontFamily: FontFamily.bold,
    },
    previewBox: {
      borderRadius: 10,
      padding: 12,
      gap: 5,
    },
    previewHeader: {
      fontSize: rfValue(12),
      fontFamily: FontFamily.bold,
    },
    previewBody: {
      fontSize: rfValue(12),
      fontFamily: FontFamily.body,
      lineHeight: rfValue(18),
    },
    previewFooter: {
      fontSize: rfValue(11),
      fontFamily: FontFamily.medium,
      marginTop: 2,
    },
    buttonsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
      marginTop: 4,
    },
    buttonChip: {
      borderRadius: 6,
      paddingHorizontal: 8,
      paddingVertical: 4,
    },
    buttonChipText: {
      fontSize: rfValue(11),
      fontFamily: FontFamily.bold,
    },
    actionButtonsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    primaryFlex: {
      flex: 2,
    },
    actionButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      height: 40,
      borderRadius: 9,
    },
    whatsappButton: {
      backgroundColor: '#16A34A',
    },
    smsButton: {
      backgroundColor: '#7E22CE',
    },
    actionButtonText: {
      color: '#FFFFFF',
      fontFamily: FontFamily.bold,
      fontSize: rfValue(12),
    },
    secondaryButtonText: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(12),
    },
    loadingContainer: {
      paddingHorizontal: 16,
      paddingVertical: 14,
      gap: 12,
    },
    emptyContainer: {
      paddingVertical: 36,
      paddingHorizontal: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyText: {
      fontSize: rfValue(12.5),
      fontFamily: FontFamily.medium,
      textAlign: 'center',
    },
  });

export default WhatsAppTemplatePickerModal;
