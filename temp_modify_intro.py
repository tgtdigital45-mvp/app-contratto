from pathlib import Path
path = Path('marketplace-app/app/(auth)/intro.tsx')
text = path.read_text()
old_import = "    FlatList,\n    Image,\n    StatusBar,\n} from 'react-native';"
new_import = "    FlatList,\n    Image,\n    StatusBar,\n    NativeSyntheticEvent,\n    NativeScrollEvent,\n} from 'react-native';"
if old_import not in text:
    raise SystemExit('import block not found')
text = text.replace(old_import, new_import, 1)
old_ref = "    const router = useRouter();\n    const [currentIndex, setCurrentIndex] = useState(0);\n    const flatListRef = useRef<FlatList>(null);"
new_ref = "    const router = useRouter();\n    const [currentIndex, setCurrentIndex] = useState(0);\n    const flatListRef = useRef<FlatList<(typeof SLIDES)[0]>>(null);"
if old_ref not in text:
    raise SystemExit('ref block not found')
text = text.replace(old_ref, new_ref, 1)
old_handle = "    const handleContinue = async () => {\n        if (currentIndex < SLIDES.length - 1) {\n            flatListRef.current?.scrollToIndex({\n                index: currentIndex + 1,\n                animated: true,\n            });\n        } else {\n            await AsyncStorage.setItem('HAS_SEEN_INTRO', 'true');\n            router.replace('/(auth)/login');\n        }\n    };"
new_handle = "    const handleContinue = async () => {\n        if (currentIndex < SLIDES.length - 1) {\n            const nextIndex = currentIndex + 1;\n            flatListRef.current?.scrollToIndex({\n                index: nextIndex,\n                animated: true,\n            });\n            setCurrentIndex(nextIndex);\n        } else {\n            await AsyncStorage.setItem('HAS_SEEN_INTRO', 'true');\n            router.replace('/(auth)/login');\n        }\n    };"
if old_handle not in text:
    raise SystemExit('handleContinue block not found')
text = text.replace(old_handle, new_handle, 1)
old_view = "    const onViewableItemsChanged = useRef(({ viewableItems }: any) => {\n        if (viewableItems.length > 0) {\n            setCurrentIndex(viewableItems[0].index);\n        }\n    }).current;\n"
new_view = "    const handleMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {\n        const nextIndex = Math.round(event.nativeEvent.contentOffset.x / width);\n        setCurrentIndex(nextIndex);\n    };\n"
if old_view not in text:
    raise SystemExit('viewable block not found')
text = text.replace(old_view, new_view, 1)
old_flatlist = "                onViewableItemsChanged={onViewableItemsChanged}\n                viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}\n"
new_flatlist = "                onMomentumScrollEnd={handleMomentumScrollEnd}\n"
if old_flatlist not in text:
    raise SystemExit('flatlist block not found')
text = text.replace(old_flatlist, new_flatlist, 1)
path.write_text(text)
