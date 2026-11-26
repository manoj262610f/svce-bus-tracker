import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'apps/mobile/**/*', 'functions/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
