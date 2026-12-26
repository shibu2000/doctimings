import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, Radius } from '../constants/theme';
import { initialsOf } from '../utils/text';

interface AvatarProps {
  name: string;
  size?: number;
  square?: boolean;
}

export const Avatar: React.FC<AvatarProps> = ({ name, size = 48, square = false }) => (
  <View
    style={[styles.box, { width: size, height: size, borderRadius: square ? Radius.lg : size / 2 }]}
    importantForAccessibility="no-hide-descendants"
    accessibilityElementsHidden
  >
    <Text style={[styles.text, { fontSize: Math.round(size * 0.36), lineHeight: Math.round(size * 0.48) }]}>{initialsOf(name)}</Text>
  </View>
);

const styles = StyleSheet.create({
  box: { backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  text: { fontWeight: '700', color: Colors.primaryDark },
});
