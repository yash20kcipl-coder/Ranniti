import { Platform } from 'react-native';

const getLocalHost = () => {
  // Machine Wi-Fi IP: 10.225.33.1 | Active Backend Port: 10001
  const PORT = '10001';
  const LOCAL_IP = '10.225.33.1';

  if (Platform.OS === 'android') {
    // Works for both physical Android device over Wi-Fi and Emulator
    return `http://${LOCAL_IP}:${PORT}`;
  }
  return `http://${LOCAL_IP}:${PORT}`;
};

const Url = {
  BaseUrl: __DEV__ ? getLocalHost() : 'https://api.ranniti.app',
  // BaseUrl: 'https://api.ranniti.app',
};

export default Url;
