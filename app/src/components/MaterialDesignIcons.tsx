import React from 'react';
import {
  Accessibility,
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowLeftRight,
  Award,
  BadgeCheck,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  Camera,
  Check,
  CheckCircle,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Church,
  Clock,
  CreditCard,
  Crosshair,
  Crown,
  Delete,
  Download,
  Droplet,
  Edit,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Filter,
  FilterX,
  Flag,
  FlaskConical,
  GraduationCap,
  Handshake,
  Hash,
  Heart,
  HelpCircle,
  History,
  Home,
  IdCard,
  Image as ImageIcon,
  ImageOff,
  Info,
  KeyRound,
  Landmark,
  Languages,
  Layers,
  List,
  ListChecks,
  ListOrdered,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Mars,
  MessageSquare,
  Mic,
  Moon,
  Palette,
  Paperclip,
  Phone,
  Plane,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  Share2,
  Shield,
  ShieldCheck,
  Signpost,
  Skull,
  SlidersHorizontal,
  Sparkles,
  Square,
  Star,
  Sun,
  Tags,
  Target,
  Transgender,
  Trash2,
  Trophy,
  Unlink,
  Upload,
  User,
  UserCheck,
  UserPen,
  UserPlus,
  Users,
  UserStar,
  UserX,
  Venus,
  VenusAndMars,
  Video,
  Volleyball,
  Vote,
  X,
} from 'lucide-react-native';
import { Image } from 'react-native';
import whatsappIcon from '../assets/images/icons/whatsapp.png';

interface IconProps {
  name: string;
  size?: number;
  color?: string;
  style?: any;
}

export const MaterialDesignIcons: React.FC<IconProps> = ({
  name,
  size = 24,
  color = '#000000',
  style,
}) => {
  const iconName = name ? name.toLowerCase() : '';
  const iconProps = { size, color, style } as any;

  // WhatsApp brand icon
  if (iconName.includes('whatsapp')) {
    return <Image source={whatsappIcon} style={{ height: size, width: size, tintColor: color }} />;
  }

  // Compound / collision-prone icons (must precede generic substring matches)
  if (iconName.includes('backspace')) {
    return <Delete {...iconProps} />;
  }
  if (iconName.includes('clock')) {
    return <Clock {...iconProps} />;
  }
  if (iconName.includes('microphone') || iconName === 'mic') {
    return <Mic {...iconProps} />;
  }
  if (iconName.includes('gender-male-female')) {
    return <VenusAndMars {...iconProps} />;
  }
  if (iconName.includes('gender-trans') || iconName.includes('transgender')) {
    return <Transgender {...iconProps} />;
  }
  if (iconName.includes('image-off') || iconName.includes('photo-off')) {
    return <ImageOff {...iconProps} />;
  }
  if (iconName.includes('filter-off')) {
    return <FilterX {...iconProps} />;
  }
  if (iconName.includes('format-list-checks') || iconName.includes('list-checks')) {
    return <ListChecks {...iconProps} />;
  }
  if (iconName.includes('check-decagram') || iconName.includes('verified')) {
    return <BadgeCheck {...iconProps} />;
  }
  if (iconName.includes('shield-key')) {
    return <KeyRound {...iconProps} />;
  }
  if (iconName.includes('shield-check')) {
    return <ShieldCheck {...iconProps} />;
  }
  if (iconName.includes('shield-account')) {
    return <Shield {...iconProps} />;
  }
  if (iconName.includes('lock-reset')) {
    return <RotateCcw {...iconProps} />;
  }
  if (iconName.includes('lock-check')) {
    return <Lock {...iconProps} />;
  }
  if (iconName.includes('home-account')) {
    return <Home {...iconProps} />;
  }
  if (iconName.includes('account-switch')) {
    return <ArrowLeftRight {...iconProps} />;
  }
  if (iconName.includes('account-edit')) {
    return <UserPen {...iconProps} />;
  }
  if (iconName.includes('account-plus') || iconName.includes('user-plus')) {
    return <UserPlus {...iconProps} />;
  }
  if (
    iconName.includes('account-cancel') ||
    iconName.includes('account-off') ||
    iconName.includes('user-x')
  ) {
    return <UserX {...iconProps} />;
  }
  if (
    iconName.includes('user-check') ||
    iconName.includes('account-check') ||
    iconName.includes('account-arrow-up')
  ) {
    return <UserCheck {...iconProps} />;
  }
  if (
    iconName.includes('user-star') ||
    iconName.includes('account-star') ||
    iconName.includes('star-circle')
  ) {
    return <UserStar {...iconProps} />;
  }
  if (iconName.includes('account-multiple') || iconName.includes('account-group')) {
    return <Users {...iconProps} />;
  }

  // Camera
  if (iconName.includes('camera')) {
    return <Camera {...iconProps} />;
  }

  // Search (must precede generic account check for account-search-outline)
  if (iconName.includes('search') || iconName.includes('magnify') || iconName.includes('find')) {
    return <Search {...iconProps} />;
  }

  // Add / Plus
  if (iconName.includes('plus') || iconName.includes('add')) {
    return <Plus {...iconProps} />;
  }

  // Close / Cancel / Cross
  if (iconName.includes('close') || iconName.includes('cancel') || iconName === 'x') {
    return <X {...iconProps} />;
  }

  // Chevrons & Arrows (whole words only: "group" contains "up", "download" contains "down")
  if (/(^|-)down(-|$)/.test(iconName)) {
    return <ChevronDown {...iconProps} />;
  }
  if (/(^|-)up(-|$)/.test(iconName)) {
    return <ChevronUp {...iconProps} />;
  }
  if (iconName.includes('chevron-left') || iconName.includes('back')) {
    return <ChevronLeft {...iconProps} />;
  }
  if (iconName.includes('chevron-right') || iconName.includes('arrow-right')) {
    return <ChevronRight {...iconProps} />;
  }
  if (iconName.includes('arrow-left')) {
    return <ArrowLeft {...iconProps} />;
  }

  // Refresh / Reload / Sync / History
  if (iconName.includes('history')) {
    return <History {...iconProps} />;
  }
  if (iconName.includes('refresh') || iconName.includes('reload') || iconName.includes('sync')) {
    return <RefreshCw {...iconProps} />;
  }

  // Calendar / Date
  if (iconName.includes('calendar') || iconName.includes('date')) {
    return <Calendar {...iconProps} />;
  }

  // Awards, Trophies & Sports
  if (iconName.includes('award')) {
    return <Award {...iconProps} />;
  }
  if (iconName.includes('trophy')) {
    return <Trophy {...iconProps} />;
  }
  if (iconName.includes('soccer')) {
    return <Volleyball {...iconProps} />;
  }

  // Checks & Squares
  if (iconName.includes('check-circle') || iconName.includes('success')) {
    return <CheckCircle {...iconProps} />;
  }
  if (iconName.includes('check-square')) {
    return <CheckSquare {...iconProps} />;
  }
  if (iconName.includes('square')) {
    return <Square {...iconProps} />;
  }
  if (iconName.includes('check')) {
    return <Check {...iconProps} />;
  }

  // Filters & Tune/Sliders
  if (iconName.includes('tune') || iconName.includes('slider')) {
    return <SlidersHorizontal {...iconProps} />;
  }
  if (iconName.includes('filter')) {
    return <Filter {...iconProps} />;
  }

  // Alerts, Notifications & Info
  if (iconName.includes('bell')) {
    return <Bell {...iconProps} />;
  }
  if (iconName.includes('alert') || iconName.includes('warning')) {
    return <AlertCircle {...iconProps} />;
  }
  if (iconName.includes('info')) {
    return <Info {...iconProps} />;
  }
  if (iconName.includes('help') || iconName.includes('question')) {
    return <HelpCircle {...iconProps} />;
  }

  // Charts
  if (iconName.includes('chart')) {
    return <BarChart3 {...iconProps} />;
  }

  // Gender icons
  if (iconName.includes('female') || iconName.includes('venus')) {
    return <Venus {...iconProps} />;
  }
  if (iconName.includes('male') || iconName.includes('mars')) {
    return <Mars {...iconProps} />;
  }
  if (iconName.includes('gender')) {
    return <VenusAndMars {...iconProps} />;
  }

  // Badges & ID Cards (must precede user / account checks)
  if (
    iconName.includes('id-card') ||
    iconName.includes('badge') ||
    iconName.includes('card-account') ||
    iconName.includes('account-card') ||
    iconName.includes('card-text') ||
    iconName.includes('card-bulleted') ||
    iconName.includes('identification')
  ) {
    return <IdCard {...iconProps} />;
  }

  // Credit Card / General Cards (Aadhaar, PAN)
  if (
    iconName.includes('credit-card') ||
    iconName.includes('card') ||
    iconName.includes('pan') ||
    iconName.includes('aadhaar')
  ) {
    return <CreditCard {...iconProps} />;
  }

  // Users & Groups
  if (iconName.includes('users') || iconName.includes('group') || iconName.includes('family')) {
    return <Users {...iconProps} />;
  }
  if (iconName.includes('user') || iconName.includes('account') || iconName.includes('person')) {
    return <User {...iconProps} />;
  }

  // Files, Books & Science
  if (iconName.includes('book')) {
    return <BookOpen {...iconProps} />;
  }
  if (iconName.includes('flask')) {
    return <FlaskConical {...iconProps} />;
  }
  if (iconName.includes('file') || iconName.includes('document')) {
    return <FileText {...iconProps} />;
  }

  // Media: Video, Play, Palette
  if (iconName.includes('video')) {
    return <Video {...iconProps} />;
  }
  if (iconName.includes('play')) {
    return <Play {...iconProps} />;
  }
  if (iconName.includes('palette')) {
    return <Palette {...iconProps} />;
  }

  // Tags
  if (iconName.includes('tag')) {
    return <Tags {...iconProps} />;
  }

  // Travel & Accessibility
  if (iconName.includes('airplane') || iconName.includes('plane') || iconName.includes('flight')) {
    return <Plane {...iconProps} />;
  }
  if (iconName.includes('human-cane') || iconName.includes('senior') || iconName.includes('accessibility')) {
    return <Accessibility {...iconProps} />;
  }

  // External link / open-in-app
  if (iconName.includes('open-in-app') || iconName.includes('external')) {
    return <ExternalLink {...iconProps} />;
  }

  // Editing & Deletion
  if (iconName.includes('delete') || iconName.includes('trash')) {
    return <Trash2 {...iconProps} />;
  }
  if (iconName.includes('edit') || iconName.includes('pencil')) {
    return <Edit {...iconProps} />;
  }

  // Sharing & Upload/Download
  if (iconName.includes('share')) {
    return <Share2 {...iconProps} />;
  }
  if (iconName.includes('download')) {
    return <Download {...iconProps} />;
  }
  if (iconName.includes('upload')) {
    return <Upload {...iconProps} />;
  }

  // Security & Authentication
  if (iconName.includes('lock') || iconName.includes('key')) {
    return <Lock {...iconProps} />;
  }
  if (iconName.includes('shield')) {
    return <Shield {...iconProps} />;
  }

  // Contact: Mail & Phone & Messages
  if (iconName.includes('mail') || iconName.includes('email')) {
    return <Mail {...iconProps} />;
  }
  if (iconName.includes('phone') || iconName.includes('call')) {
    return <Phone {...iconProps} />;
  }
  if (iconName.includes('message') || iconName.includes('chat') || iconName.includes('sms')) {
    return <MessageSquare {...iconProps} />;
  }

  // Visibility
  if (iconName.includes('eye-off') || iconName.includes('hide')) {
    return <EyeOff {...iconProps} />;
  }
  if (iconName.includes('eye') || iconName.includes('show')) {
    return <Eye {...iconProps} />;
  }

  // Buildings, Cities, Offices, Booths, Societies, Domains
  if (
    iconName.includes('building') ||
    iconName.includes('domain') ||
    iconName.includes('city') ||
    iconName.includes('office') ||
    iconName.includes('booth') ||
    iconName.includes('town') ||
    iconName.includes('society') ||
    iconName.includes('home-group')
  ) {
    return <Building2 {...iconProps} />;
  }

  // Religious & Cultural Landmarks
  if (iconName.includes('church')) {
    return <Church {...iconProps} />;
  }
  if (
    iconName.includes('landmark') ||
    iconName.includes('temple') ||
    iconName.includes('religion')
  ) {
    return <Landmark {...iconProps} />;
  }

  // Work & Professions
  if (
    iconName.includes('briefcase') ||
    iconName.includes('work') ||
    iconName.includes('profession') ||
    iconName.includes('occupation') ||
    iconName.includes('job')
  ) {
    return <Briefcase {...iconProps} />;
  }

  // Flag & Political Parties
  if (iconName.includes('flag')) {
    return <Flag {...iconProps} />;
  }

  // Vote & Electoral
  if (iconName.includes('vote')) {
    return <Vote {...iconProps} />;
  }
  if (iconName.includes('handshake')) {
    return <Handshake {...iconProps} />;
  }

  // Crown & Honors
  if (iconName.includes('crown')) {
    return <Crown {...iconProps} />;
  }

  // Droplet & Blood Group
  if (iconName.includes('water') || iconName.includes('blood') || iconName.includes('droplet')) {
    return <Droplet {...iconProps} />;
  }

  // GPS, Crosshair, Target
  if (iconName.includes('target') || iconName.includes('bullseye')) {
    return <Target {...iconProps} />;
  }
  if (
    iconName.includes('gps') ||
    iconName.includes('crosshair') ||
    iconName.includes('crosshairs')
  ) {
    return <Crosshair {...iconProps} />;
  }

  // Signpost, Directions
  if (iconName.includes('sign') || iconName.includes('direction') || iconName.includes('signpost')) {
    return <Signpost {...iconProps} />;
  }

  // Unlink / Link-off
  if (iconName.includes('unlink') || iconName.includes('link-off')) {
    return <Unlink {...iconProps} />;
  }

  // Numbers & Ordering
  if (
    iconName.includes('list-numbered') ||
    iconName.includes('list-ordered') ||
    iconName.includes('numbered') ||
    iconName.includes('format-list-numbered')
  ) {
    return <ListOrdered {...iconProps} />;
  }
  if (iconName.includes('list')) {
    return <List {...iconProps} />;
  }
  if (iconName.includes('numeric') || iconName.includes('hash') || iconName.includes('number')) {
    return <Hash {...iconProps} />;
  }

  // Skull / Deceased
  if (iconName.includes('skull') || iconName.includes('dead') || iconName.includes('deceased')) {
    return <Skull {...iconProps} />;
  }

  // Heart / Pulse
  if (iconName.includes('heart')) {
    return <Heart {...iconProps} />;
  }

  // Languages / Translate
  if (iconName.includes('translate') || iconName.includes('language')) {
    return <Languages {...iconProps} />;
  }

  // Home & Locations
  if (iconName.includes('home')) {
    return <Home {...iconProps} />;
  }
  if (iconName.includes('map') || iconName.includes('pin') || iconName.includes('location')) {
    return <MapPin {...iconProps} />;
  }

  // Image & Attachments
  if (iconName.includes('image') || iconName.includes('photo')) {
    return <ImageIcon {...iconProps} />;
  }
  if (iconName.includes('attachment') || iconName.includes('paperclip')) {
    return <Paperclip {...iconProps} />;
  }

  // Education
  if (iconName.includes('school') || iconName.includes('education')) {
    return <GraduationCap {...iconProps} />;
  }

  // Logout
  if (iconName.includes('logout')) {
    return <LogOut {...iconProps} />;
  }

  // Stars & Sparkles
  if (iconName.includes('star')) {
    return <Star {...iconProps} />;
  }
  if (iconName.includes('sparkle')) {
    return <Sparkles {...iconProps} />;
  }

  // UI Layers & Settings
  if (iconName.includes('layer')) {
    return <Layers {...iconProps} />;
  }
  if (iconName.includes('setting') || iconName.includes('gear')) {
    return <Settings {...iconProps} />;
  }
  if (iconName.includes('sun') || iconName.includes('light')) {
    return <Sun {...iconProps} />;
  }
  if (iconName.includes('moon') || iconName.includes('dark')) {
    return <Moon {...iconProps} />;
  }
  if (iconName.includes('activity') || iconName.includes('stats')) {
    return <Activity {...iconProps} />;
  }

  // Default Fallback Icon
  return <Info {...iconProps} />;
};

export default MaterialDesignIcons;
