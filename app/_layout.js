import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useGameStore } from '../src/store/gameStore';
import { audio } from '../src/services/audioService';
import { COLORS } from '../src/constants/theme';

export default function RootLayout() {
  const loadPersisted = useGameStore((state) => state.loadPersisted);

  useEffect(() => {
    loadPersisted();
    audio.init();
  }, []);

  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <StatusBar style="light" backgroundColor={COLORS.bgDark} />
        <View style={styles.container}>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: COLORS.bgDark },
              animation: 'fade',
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="home" />
            <Stack.Screen name="mode-select" />
            <Stack.Screen name="gameplay" options={{ gestureEnabled: false }} />
            <Stack.Screen name="time-powers" options={{ presentation: 'transparentModal' }} />
            <Stack.Screen name="game-over" options={{ gestureEnabled: false }} />
            <Stack.Screen name="skins" />
            <Stack.Screen name="leaderboard" />
            <Stack.Screen name="rewards" />
            <Stack.Screen name="challenge" />
            <Stack.Screen name="achievements" />
            <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
          </Stack>
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgDark,
  },
});
