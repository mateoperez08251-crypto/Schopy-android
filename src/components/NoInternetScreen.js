import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Modal } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import NetInfo from '@react-native-community/netinfo';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const WifiLoader = () => {
  const outerBack = useRef(new Animated.Value(0)).current;
  const outerFront = useRef(new Animated.Value(0)).current;
  const middleBack = useRef(new Animated.Value(0)).current;
  const middleFront = useRef(new Animated.Value(0)).current;
  const innerBack = useRef(new Animated.Value(0)).current;
  const innerFront = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const startAnim = (anim, delay) => {
      setTimeout(() => {
        Animated.loop(
          Animated.timing(anim, {
            toValue: 1,
            duration: 1800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          })
        ).start();
      }, delay * 1000);
    };

    startAnim(outerBack, 0.3);
    startAnim(outerFront, 0.15);
    startAnim(middleBack, 0.25);
    startAnim(middleFront, 0.1);
    startAnim(innerBack, 0.2);
    startAnim(innerFront, 0.05);
  }, []);

  const getInterpolation = (anim, range) => {
    return anim.interpolate({
      inputRange: [0, 0.25, 0.65, 0.8, 1],
      outputRange: range,
    });
  };

  const outerOffset = [25, 0, 301, 276, 276];
  const middleOffset = [17, 0, 204, 187, 187];
  const innerOffset = [9, 0, 106, 97, 97];

  // Naranja
  const frontColor = '#f97316'; 
  const backColor = '#ffedd5'; 

  return (
    <View style={styles.loaderContainer}>
      <View style={styles.svgWrapper}>
        <Svg width={86} height={86} viewBox="0 0 86 86" style={styles.svgAbs}>
          <AnimatedCircle
            cx={43} cy={43} r={40}
            stroke={backColor}
            strokeWidth={6} strokeLinecap="round" fill="none"
            strokeDasharray="62.75 188.25"
            strokeDashoffset={getInterpolation(outerBack, outerOffset)}
            rotation="-100" origin="43, 43"
          />
          <AnimatedCircle
            cx={43} cy={43} r={40}
            stroke={frontColor}
            strokeWidth={6} strokeLinecap="round" fill="none"
            strokeDasharray="62.75 188.25"
            strokeDashoffset={getInterpolation(outerFront, outerOffset)}
            rotation="-100" origin="43, 43"
          />
        </Svg>

        <Svg width={60} height={60} viewBox="0 0 60 60" style={styles.svgAbs}>
          <AnimatedCircle
            cx={30} cy={30} r={27}
            stroke={backColor}
            strokeWidth={6} strokeLinecap="round" fill="none"
            strokeDasharray="42.5 127.5"
            strokeDashoffset={getInterpolation(middleBack, middleOffset)}
            rotation="-100" origin="30, 30"
          />
          <AnimatedCircle
            cx={30} cy={30} r={27}
            stroke={frontColor}
            strokeWidth={6} strokeLinecap="round" fill="none"
            strokeDasharray="42.5 127.5"
            strokeDashoffset={getInterpolation(middleFront, middleOffset)}
            rotation="-100" origin="30, 30"
          />
        </Svg>

        <Svg width={34} height={34} viewBox="0 0 34 34" style={styles.svgAbs}>
          <AnimatedCircle
            cx={17} cy={17} r={14}
            stroke={backColor}
            strokeWidth={6} strokeLinecap="round" fill="none"
            strokeDasharray="22 66"
            strokeDashoffset={getInterpolation(innerBack, innerOffset)}
            rotation="-100" origin="17, 17"
          />
          <AnimatedCircle
            cx={17} cy={17} r={14}
            stroke={frontColor}
            strokeWidth={6} strokeLinecap="round" fill="none"
            strokeDasharray="22 66"
            strokeDashoffset={getInterpolation(innerFront, innerOffset)}
            rotation="-100" origin="17, 17"
          />
        </Svg>
      </View>
      <Text style={styles.searchingText}>buscando...</Text>
    </View>
  );
};

export default function NoInternetScreen() {
  const [isConnected, setIsConnected] = useState(true);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      // isInternetReachable can be null when checking, we treat false as disconnected
      if (state.isConnected === false) {
        setIsConnected(false);
      } else {
        setIsConnected(true);
      }
    });
    return () => unsubscribe();
  }, []);

  if (isConnected) return null;

  return (
    <Modal visible={true} transparent={false} animationType="fade">
      <View style={styles.container}>
        <WifiLoader />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loaderContainer: {
    width: 64,
    height: 64,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    transform: [{ scale: 1.5 }],
  },
  svgWrapper: {
    width: 86,
    height: 86,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  svgAbs: {
    position: 'absolute',
  },
  searchingText: {
    position: 'absolute',
    bottom: -35,
    fontSize: 14,
    fontWeight: '500',
    color: '#414856',
    letterSpacing: 0.2,
    textTransform: 'lowercase',
  },
  funnyText: {
    marginTop: 40,
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    paddingHorizontal: 20,
  }
});
