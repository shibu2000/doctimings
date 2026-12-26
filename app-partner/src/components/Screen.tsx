import React from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing } from '../constants/theme';
import { Header } from './Header';

interface ScreenProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightAction?: React.ReactNode;
  headerContent?: React.ReactNode;
  tab?: boolean;
  scroll?: boolean;
  keyboard?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentStyle?: StyleProp<ViewStyle>;
  overlay?: React.ReactNode;
  children: React.ReactNode;
}

export const Screen: React.FC<ScreenProps> = ({
  title,
  subtitle,
  showBack = true,
  onBack,
  rightAction,
  headerContent,
  tab = false,
  scroll = true,
  keyboard = false,
  refreshing = false,
  onRefresh,
  contentStyle,
  overlay,
  children,
}) => {
  const body = scroll ? (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.content, contentStyle]}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} tintColor={Colors.primary} /> : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, contentStyle]}>{children}</View>
  );

  return (
    <SafeAreaView style={[styles.safe, title ? styles.withHeader : null]} edges={tab ? ['top', 'left', 'right'] : ['top', 'bottom', 'left', 'right']}>
      {title ? (
        <Header title={title} subtitle={subtitle} showBack={!tab && showBack} onBack={onBack} rightAction={rightAction} large={tab}>
          {headerContent}
        </Header>
      ) : null}
      <View style={styles.body}>
        {keyboard ? (
          <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            {body}
          </KeyboardAvoidingView>
        ) : (
          body
        )}
      </View>
      {overlay}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  withHeader: { backgroundColor: Colors.surface },
  body: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  content: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxxl },
});
