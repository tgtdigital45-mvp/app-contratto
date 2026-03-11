from pathlib import Path
path = Path('marketplace-app/app/(auth)/intro.tsx')
text = path.read_text()
old_import = "import React, { useState, useRef } from 'react';\nimport {\n    StyleSheet,\n    View,\n    Text,\n    TouchableOpacity,\n    FlatList,\n    Image,\n    StatusBar,\n    NativeSyntheticEvent,\n    NativeScrollEvent,\n} from 'react-native';\n"
new_import = "import React, { useState, useRef } from 'react';\nimport {\n    StyleSheet,\n    View,\n    Text,\n    TouchableOpacity,\n    FlatList,\n    Image,\n    StatusBar,\n    NativeSyntheticEvent,\n    NativeScrollEvent,\n    useWindowDimensions,\n} from 'react-native';\n"
if old_import not in text:
    raise SystemExit('import block not found for update')
text = text.replace(old_import, new_import, 1)
text = text.replace("const { width, height } = Dimensions.get('window');\n\n", '', 1)
component_insert = "    const router = useRouter();\n    const [currentIndex, setCurrentIndex] = useState(0);\n    const flatListRef = useRef<FlatList<(typeof SLIDES)[0]>>(null);\n"
new_component_insert = component_insert.replace("const router = useRouter();", "const router = useRouter();\n    const { width, height } = useWindowDimensions();\n    const isPortrait = height >= width;\n    const slideImageHeight = Math.min(height * (isPortrait ? 0.55 : 0.65), 440);\n    const footerPaddingHorizontal = Math.max(Spacing.lg, width * 0.08);\n    const contentPaddingHorizontal = Math.max(Spacing.lg, width * 0.07);")
text = text.replace(component_insert, new_component_insert, 1)
text = text.replace("        <View style={styles.slide}>", "        <View style={[styles.slide, { width, minHeight: height }] }>", 1)
text = text.replace("            <View style={styles.imageContainer}>", "            <View style={[styles.imageContainer, { height: slideImageHeight }] }>", 1)
text = text.replace("            <View style={styles.contentContainer}>", "            <View style={[styles.contentContainer, { paddingHorizontal: contentPaddingHorizontal }] }>", 1)
flatlist_block = "            <FlatList\n                ref={flatListRef}\n                data={SLIDES}\n                renderItem={renderItem}\n                horizontal\n                pagingEnabled\n                showsHorizontalScrollIndicator={false}\n                onMomentumScrollEnd={handleMomentumScrollEnd}\n                keyExtractor={(item) => item.id}\n                bounces={false}\n            />\n"
new_flatlist_block = "            <FlatList\n                ref={flatListRef}\n                data={SLIDES}\n                renderItem={renderItem}\n                horizontal\n                pagingEnabled\n                showsHorizontalScrollIndicator={false}\n                onMomentumScrollEnd={handleMomentumScrollEnd}\n                contentContainerStyle={{ minHeight: height }}\n                keyExtractor={(item) => item.id}\n                bounces={false}\n            />\n"
if flatlist_block not in text:
    raise SystemExit('FlatList block not found for update')
text = text.replace(flatlist_block, new_flatlist_block, 1)
text = text.replace("            <SafeAreaView style={styles.footer}>", "            <SafeAreaView style={[styles.footer, { paddingHorizontal: footerPaddingHorizontal }]}>", 1)
text = text.replace("    slide: {\n        width,\n        flex: 1,\n    },", "    slide: {\n        flex: 1,\n    },", 1)
text = text.replace("    imageContainer: {\n        width: '100%',\n        height: height * 0.55,\n        backgroundColor: Colors.white,\n        borderBottomLeftRadius: 40,\n        borderBottomRightRadius: 40,\n        overflow: 'hidden',\n    },", "    imageContainer: {\n        width: '100%',\n        backgroundColor: Colors.white,\n        borderBottomLeftRadius: 40,\n        borderBottomRightRadius: 40,\n        overflow: 'hidden',\n    },", 1)
text = text.replace("    contentContainer: {\n        flex: 1,\n        padding: Spacing.xxl,\n        alignItems: 'center',\n        justifyContent: 'center',\n    },", "    contentContainer: {\n        flex: 1,\n        paddingVertical: Spacing.xxl,\n        alignItems: 'center',\n        justifyContent: 'center',\n    },", 1)
text = text.replace("    legalLinks: {\n        flexDirection: 'row',\n        justifyContent: 'center',\n        paddingTop: Spacing.md,\n        opacity: 0.6,\n    },", "    legalLinks: {\n        flexDirection: 'row',\n        justifyContent: 'center',\n        flexWrap: 'wrap',\n        paddingTop: Spacing.md,\n        opacity: 0.6,\n    },", 1)
path.write_text(text)
