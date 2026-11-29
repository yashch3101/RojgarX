import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const BottomNavBar = ({ state, descriptors, navigation }: any) => {
  const insets = useSafeAreaInsets();

  const getIconName = (routeName: string, isFocused: boolean) => {
    switch (routeName) {
      case 'Jobs': return isFocused ? 'briefcase' : 'briefcase-outline';
      case 'Interview': return isFocused ? 'reader' : 'reader-outline';
      case 'Freelance': return isFocused ? 'briefcase' : 'briefcase-outline';
      case 'Degree': return isFocused ? 'school' : 'school-outline';
      default: return 'help-circle-outline';
    }
  };

  return (
    <View style={[styles.navContainer, { paddingBottom: insets.bottom > 0 ? insets.bottom : 15 }]}>
      {state.routes.map((route: any, index: number) => {
        const { options } = descriptors[route.key];
        const label = options.tabBarLabel !== undefined ? options.tabBarLabel : route.name;
        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!isFocused && !event.defaultPrevented) navigation.navigate(route.name);
        };

        return (
          <TouchableOpacity key={route.key} style={styles.tab} onPress={onPress} activeOpacity={0.7}>
            <Ionicons
              name={getIconName(route.name, isFocused) as any}
              size={24}
              color={isFocused ? '#FF6B00' : '#6B7280'} // Orange for active
            />
            <Text style={[styles.tabLabel, isFocused && styles.activeTabLabel]}>{label}</Text>
            {isFocused && <View style={styles.activeIndicator} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  navContainer: {
    flexDirection: 'row', justifyContent: 'space-around',
    backgroundColor: '#050B14', // Dark Navy
    paddingTop: 12, borderTopWidth: 1, borderTopColor: '#1E293B', // Dark border
  },
  tab: { alignItems: 'center', justifyContent: 'center', flex: 1, paddingBottom: 10, position: 'relative' },
  tabLabel: { fontSize: 11, color: '#6B7280', marginTop: 4, fontWeight: '500' },
  activeTabLabel: { color: '#FF6B00', fontWeight: '600' },
  activeIndicator: { position: 'absolute', bottom: 0, width: 30, height: 3, backgroundColor: '#FF6B00', borderTopLeftRadius: 3, borderTopRightRadius: 3 },
});

export default BottomNavBar;