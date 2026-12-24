const React = require('react');
const jsxRuntime = require('react/jsx-runtime');
const jsxDevRuntime = require('react/jsx-dev-runtime');
const { AppRegistry, LogBox, Text, TextInput } = require('react-native');

// Disable system font scaling globally for all Text and TextInput components
// before any app or library module executes (React 19 ignores defaultProps on
// function components, and RN 0.87 Text/TextInput are function components).
if (!global.__FONT_SCALING_DISABLED__) {
    global.__FONT_SCALING_DISABLED__ = true;

    const isTextComponent = type => type === Text || type === TextInput;
    const withNoFontScaling = props =>
        props && props.allowFontScaling === false
            ? props
            : { ...props, allowFontScaling: false };

    const originalCreateElement = React.createElement;
    React.createElement = (type, props, ...children) =>
        originalCreateElement(
            type,
            isTextComponent(type) ? withNoFontScaling(props) : props,
            ...children,
        );

    const originalJsx = jsxRuntime.jsx;
    jsxRuntime.jsx = (type, props, key) =>
        originalJsx(
            type,
            isTextComponent(type) ? withNoFontScaling(props) : props,
            key,
        );

    const originalJsxs = jsxRuntime.jsxs;
    jsxRuntime.jsxs = (type, props, key) =>
        originalJsxs(
            type,
            isTextComponent(type) ? withNoFontScaling(props) : props,
            key,
        );

    if (typeof jsxDevRuntime.jsxDEV === 'function') {
        const originalJsxDEV = jsxDevRuntime.jsxDEV;
        jsxDevRuntime.jsxDEV = (type, props, key, isStaticChildren, source, self) =>
            originalJsxDEV(
                type,
                isTextComponent(type) ? withNoFontScaling(props) : props,
                key,
                isStaticChildren,
                source,
                self,
            );
    }
}

require('react-native-gesture-handler');
const App = require('./App').default;
const { name: appName } = require('./app.json');
const { enableScreens } = require('react-native-screens');
const { configureReanimatedLogger, ReanimatedLogLevel } = require('react-native-reanimated');

enableScreens(true);

configureReanimatedLogger({
    level: ReanimatedLogLevel.warn,
    strict: false,
});

// Suppress known Reanimated v4.6.0 carousel dependency warning (Issue #953)
const originalWarn = console.warn;
console.warn = (...args) => {
    if (typeof args[0] === 'string' && args[0].includes('[Reanimated] dependencies should only be used in web implementation')) {
        return;
    }
    originalWarn(...args);
};

LogBox.ignoreAllLogs();

if (!__DEV__) {
    console.log = () => { };
    console.error = () => { };
    console.warn = () => { };
    console.info = () => { };
    console.debug = () => { };
}

AppRegistry.registerComponent(appName, () => App);
