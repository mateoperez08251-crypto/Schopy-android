import React from 'react';
import TermsScreen from './TermsScreen';

const PrivacyPolicyScreen = ({ navigation, route }) => (
  <TermsScreen
    navigation={navigation}
    route={{
      ...route,
      params: { ...(route?.params || {}), initialTab: 'privacy' },
    }}
  />
);

export default PrivacyPolicyScreen;
