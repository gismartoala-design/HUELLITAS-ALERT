import React from 'react';
import{TouchableOpacity, View, Text, StyleSheet} from 'react-native';
import {Ionicons} from '@expo/vector-icons';

interface ThemeButtonProps {
    darkMode: boolean;
    onToggle: () => void;
}

export default function ThemeButton({darkMode, onToggle}: ThemeButtonProps) {
    return (
        <TouchableOpacity onPress={onToggle} style={[styles.button,{backgroundColor: darkMode ? '#333' : '#fff'}]}>
            <Ionicons name={darkMode ? "moon" : "sunny"} size={24} color={darkMode ? "#fff" : "#000"} />
        </TouchableOpacity>
    )
}
const styles = StyleSheet.create({
    button: {
        padding: 12,
        borderRadius: 50,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 3,
    },
});
