// import React from 'react';
// import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
// import { Ionicons } from '@expo/vector-icons';
// import { LinearGradient } from 'expo-linear-gradient';

// const HeroSection = () => {
//   return (
//     <LinearGradient 
//       colors={['#EEF2FF', '#F3E8FF', '#F8FAFC']} 
//       start={{ x: 0, y: 0 }}
//       end={{ x: 1, y: 1 }}
//       style={styles.cardContainer}
//     >
//       <View style={styles.textContent}>
//         <View style={styles.greetingContainer}>
//           <Ionicons name="sunny" size={16} color="#F59E0B" />
//           <Text style={styles.greetingText}>Good Morning, Ankit 👋</Text>
//         </View>

//         <Text style={styles.mainTitle}>
//           Find the Right Opportunity,{'\n'}
//           Build Your <Text style={styles.highlightText}>Future.</Text>
//         </Text>

//         <Text style={styles.subText}>
//           AI-powered matching tailored just for your skills and goals.
//         </Text>

//         <TouchableOpacity style={styles.exploreButton} activeOpacity={0.8}>
//           <Text style={styles.buttonText}>Explore Jobs</Text>
//           <Ionicons name="arrow-forward" size={16} color="#FFF" />
//         </TouchableOpacity>
//       </View>

//       <Image
//         source={{ uri: 'https://cdn3d.iconscout.com/3d/premium/thumb/web-developer-4506461-3738664.png' }}
//         style={styles.illustration}
//         resizeMode="contain"
//       />
//     </LinearGradient>
//   );
// };

// const styles = StyleSheet.create({
//   cardContainer: {
//     borderRadius: 24,
//     padding: 20,
//     flexDirection: 'row',
//     overflow: 'hidden',
//     position: 'relative',
//     minHeight: 220,
//   },
//   textContent: {
//     width: '65%',
//     zIndex: 10,
//   },
//   greetingContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#FFFFFF',
//     alignSelf: 'flex-start',
//     paddingVertical: 6,
//     paddingHorizontal: 12,
//     borderRadius: 20,
//     gap: 6,
//     marginBottom: 12,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 1 },
//     shadowOpacity: 0.05,
//     shadowRadius: 2,
//     elevation: 2,
//   },
//   greetingText: {
//     fontSize: 12,
//     color: '#4B5563',
//     fontWeight: '600',
//   },
//   mainTitle: {
//     fontSize: 22,
//     fontWeight: '800',
//     color: '#1F2937',
//     lineHeight: 30,
//     marginBottom: 10,
//   },
//   highlightText: {
//     color: '#4F46E5',
//   },
//   subText: {
//     fontSize: 12,
//     color: '#6B7280',
//     lineHeight: 18,
//     marginBottom: 20,
//     paddingRight: 10,
//   },
//   exploreButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#6366F1',
//     alignSelf: 'flex-start',
//     paddingVertical: 10,
//     paddingHorizontal: 20,
//     borderRadius: 25,
//     gap: 8,
//   },
//   buttonText: {
//     color: '#FFFFFF',
//     fontSize: 14,
//     fontWeight: '600',
//   },
//   illustration: {
//     position: 'absolute',
//     right: -30, 
//     bottom: -15,
//     width: 170,
//     height: 190,
//     zIndex: 1,
//   },
// });

// export default HeroSection;

