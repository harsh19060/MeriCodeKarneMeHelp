import type { CodeModule, ModuleCategory, ModuleParameter, ParameterKind } from './types'

const parameter = (
  id: string,
  label: string,
  kind: ParameterKind,
  placeholder: string,
  description: string,
  required = true,
  voiceAliases: string[] = []
): ModuleParameter => ({
  id,
  label,
  kind,
  placeholder,
  description,
  required,
  voiceAliases: [...new Set([id.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase(), label.toLowerCase(), ...voiceAliases])]
})

const id = (key: string, label: string, placeholder = 'myName', description = 'Use a Java identifier, such as a variable or method name.', voiceAliases: string[] = []) =>
  parameter(key, label, 'identifier', placeholder, description, true, voiceAliases)
const type = (key: string, label = 'Type', placeholder = 'int', description = 'Enter the Java type explicitly, such as int, String, or List<String>.', voiceAliases: string[] = []) =>
  parameter(key, label, 'type', placeholder, description, true, voiceAliases)
const expr = (key: string, label: string, placeholder: string, description: string, required = true, voiceAliases: string[] = []) =>
  parameter(key, label, 'expression', placeholder, description, required, voiceAliases)
const code = (key: string, label: string, placeholder = '', description = 'Enter the exact Java text to place here. This field is not generated or interpreted.', required = false, voiceAliases: string[] = []) =>
  parameter(key, label, 'code', placeholder, description, required, voiceAliases)
const number = (key: string, label: string, placeholder: string, description: string, voiceAliases: string[] = []) =>
  parameter(key, label, 'number', placeholder, description, true, voiceAliases)

const module = (
  key: string,
  name: string,
  category: ModuleCategory,
  description: string,
  template: string,
  parameters: ModuleParameter[]
): CodeModule => ({ id: key, name, category, description, voiceAliases: [name.toLocaleLowerCase()], template, parameters })

export const moduleCategories: ModuleCategory[] = [
  'Basic',
  'Control flow',
  'Object-oriented',
  'Exception handling',
  'Collections'
]

export const javaModules: CodeModule[] = [
  module('variable-declaration', 'Variable declaration', 'Basic', 'Declare a variable and provide its initial value.', '{{type}} {{name}} = {{value}};', [type('type'), id('name', 'Variable name'), expr('value', 'Initial value', 'count + 1', 'Enter the exact Java expression or literal to assign.')]),
  module('constant-declaration', 'Constant declaration', 'Basic', 'Declare a final variable with an explicit initial value.', 'final {{type}} {{name}} = {{value}};', [type('type'), id('name', 'Constant name', 'MAX_SIZE'), expr('value', 'Initial value', '100', 'Enter the exact Java expression or literal to assign.')]),
  module('print-statement', 'Print statement', 'Basic', 'Print the supplied text or expression to standard output.', 'System.out.println({{value}});', [expr('value', 'Value to print', '"Hello"', 'Enter a Java string literal including quotes, or an expression.')]),
  module('scanner-input', 'Scanner input', 'Basic', 'Create a Scanner and read one explicitly chosen value.', 'Scanner {{scannerName}} = new Scanner(System.in);\n{{type}} {{variableName}} = {{scannerName}}.{{readMethod}}();', [id('scannerName', 'Scanner variable', 'scanner'), type('type'), id('variableName', 'Variable name', 'input'), id('readMethod', 'Read method', 'nextInt', 'Enter the Scanner method you intend to call, such as nextInt or nextLine.')]),
  module('array-declaration', 'Array declaration', 'Basic', 'Declare an array with the supplied type, name, and size.', '{{type}}[] {{name}} = new {{type}}[{{size}}];', [type('type'), id('name', 'Array name'), number('size', 'Array size', '10', 'Enter a non-negative whole number.')]),
  module('array-initialization', 'Array initialization', 'Basic', 'Initialize an array with the exact comma-separated values you supply.', '{{type}}[] {{name}} = { {{values}} };', [type('type'), id('name', 'Array name'), expr('values', 'Values', '1, 2, 3', 'Enter the Java values exactly as they should appear, separated by commas.')]),

  module('for-loop', 'For loop', 'Control flow', 'Create a counted loop. Start, limit, and update are all supplied by you.', 'for (int {{variable}} = {{start}}; {{variable}} < {{limit}}; {{increment}}) {\n    \n}\n', [id('variable', 'Loop variable', 'i', undefined, ['चर', 'वेरिएबल']), expr('start', 'Start value', '0', 'Enter the starting expression explicitly.', true, ['शुरुआत', 'शुरू']), expr('limit', 'Limit expression', 'length', 'Enter the expression used as the exclusive upper bound.', true, ['सीमा']), expr('increment', 'Update expression', 'i++', 'Enter the exact update expression.', true, ['इंक्रीमेंट', 'वृद्धि'])]),
  module('enhanced-for-loop', 'Enhanced for loop', 'Control flow', 'Create an enhanced for loop over the collection or array you specify.', 'for ({{type}} {{item}} : {{collection}}) {\n    \n}\n', [type('type', 'Element type'), id('item', 'Loop variable'), expr('collection', 'Collection or array', 'items', 'Enter the exact collection or array expression.')]),
  module('while-loop', 'While loop', 'Control flow', 'Create a while loop using your condition.', 'while ({{condition}}) {\n    \n}\n', [expr('condition', 'Condition', 'isReady', 'Enter the complete Java condition.')]),
  module('do-while-loop', 'Do-while loop', 'Control flow', 'Create a do-while loop using your condition.', 'do {\n    \n} while ({{condition}});\n', [expr('condition', 'Condition', 'isReady', 'Enter the complete Java condition.')]),
  module('if-statement', 'If statement', 'Control flow', 'Create an if block using your condition.', 'if ({{condition}}) {\n    \n}\n', [expr('condition', 'Condition', 'score >= 50', 'Enter the complete Java condition.')]),
  module('if-else-statement', 'If-else statement', 'Control flow', 'Create if and else blocks using your condition.', 'if ({{condition}}) {\n    \n} else {\n    \n}\n', [expr('condition', 'Condition', 'isValid', 'Enter the complete Java condition.')]),
  module('nested-if', 'Nested if', 'Control flow', 'Create nested if blocks using both conditions you specify.', 'if ({{outerCondition}}) {\n    if ({{innerCondition}}) {\n        \n    }\n}\n', [expr('outerCondition', 'Outer condition', 'isLoggedIn', 'Enter the outer Java condition.'), expr('innerCondition', 'Inner condition', 'hasPermission', 'Enter the inner Java condition.')]),
  module('switch-statement', 'Switch statement', 'Control flow', 'Create a switch block. Case labels and bodies are entered as exact Java text.', 'switch ({{expression}}) {\n{{cases}}\n}\n', [expr('expression', 'Switch expression', 'day', 'Enter the expression to switch on.'), code('cases', 'Case labels and bodies', '    case 1:\n        break;', 'Enter complete case/default labels and their bodies exactly as Java text.', false)]),

  module('class-declaration', 'Class declaration', 'Object-oriented', 'Create a class shell with optional member text.', 'public class {{className}} {\n{{members}}\n}\n', [id('className', 'Class name', 'Student'), code('members', 'Members', '    ', 'Optional exact member declarations. Leave blank for an empty class.')]),
  module('object-creation', 'Object creation', 'Object-oriented', 'Create an object using the type and constructor arguments you supply.', '{{type}} {{variableName}} = new {{type}}({{arguments}});', [type('type'), id('variableName', 'Variable name', 'item'), code('arguments', 'Constructor arguments', '', 'Optional comma-separated constructor arguments.', false)]),
  module('constructor', 'Constructor', 'Object-oriented', 'Create a constructor shell with your name and parameter list.', 'public {{constructorName}}({{parameters}}) {\n    \n}\n', [id('constructorName', 'Constructor name', 'Student'), code('parameters', 'Parameters', '', 'Optional exact Java parameter declarations.', false)]),
  module('method-declaration', 'Method declaration', 'Object-oriented', 'Create a method shell. The method body is optional text you provide.', 'public {{returnType}} {{methodName}}({{parameters}}) {\n{{body}}\n}\n', [type('returnType', 'Return type', 'void'), id('methodName', 'Method name'), code('parameters', 'Parameters', '', 'Optional exact Java parameter declarations.', false), code('body', 'Method body', '    ', 'Optional exact method body text. No logic is generated.', false)]),
  module('method-call', 'Method call', 'Object-oriented', 'Call the exact target and method you specify.', '{{target}}.{{methodName}}({{arguments}});', [expr('target', 'Target expression', 'service', 'Enter the receiver or class name explicitly.'), id('methodName', 'Method name'), code('arguments', 'Arguments', '', 'Optional comma-separated arguments.', false)]),
  module('inheritance-declaration', 'Inheritance declaration', 'Object-oriented', 'Declare a class that extends the parent type you specify.', 'public class {{childClass}} extends {{parentClass}} {\n    \n}\n', [id('childClass', 'Child class', 'Dog'), type('parentClass', 'Parent type', 'Animal')]),
  module('interface-declaration', 'Interface declaration', 'Object-oriented', 'Create an interface shell with optional declarations you supply.', 'public interface {{interfaceName}} {\n{{members}}\n}\n', [id('interfaceName', 'Interface name', 'Readable'), code('members', 'Declarations', '    void read();', 'Optional exact method or constant declarations.', false)]),
  module('getter-setter', 'Getter and setter', 'Object-oriented', 'Create getter and setter methods using the names and type you provide.', 'public {{type}} {{getterName}}() {\n    return {{fieldName}};\n}\n\npublic void {{setterName}}({{type}} value) {\n    this.{{fieldName}} = value;\n}\n', [type('type'), id('fieldName', 'Field name', 'age'), id('getterName', 'Getter name', 'getAge', 'Enter the exact getter method name.'), id('setterName', 'Setter name', 'setAge', 'Enter the exact setter method name.')]),

  module('try-catch', 'Try-catch', 'Exception handling', 'Create try and catch blocks using your exception type and variable name.', 'try {\n    \n} catch ({{exceptionType}} {{exceptionName}}) {\n    \n}\n', [type('exceptionType', 'Exception type', 'IOException'), id('exceptionName', 'Exception variable', 'exception')]),
  module('try-catch-finally', 'Try-catch-finally', 'Exception handling', 'Create try, catch, and finally blocks using your exception details.', 'try {\n    \n} catch ({{exceptionType}} {{exceptionName}}) {\n    \n} finally {\n    \n}\n', [type('exceptionType', 'Exception type', 'IOException'), id('exceptionName', 'Exception variable', 'exception')]),
  module('throw-statement', 'Throw statement', 'Exception handling', 'Throw the exception expression you supply.', 'throw {{exceptionExpression}};', [expr('exceptionExpression', 'Exception expression', 'new IllegalArgumentException("message")', 'Enter the exact exception expression, including constructor arguments.')]),
  module('throws-declaration', 'Throws declaration', 'Exception handling', 'Add an explicit throws clause to the method signature you provide.', '{{methodSignature}} throws {{exceptionTypes}};', [code('methodSignature', 'Method signature', 'public void readFile()', 'Enter the exact method signature without a trailing semicolon.', true), code('exceptionTypes', 'Exception types', 'IOException', 'Enter one or more exception types exactly as they should appear.', true)]),

  module('arraylist-declaration', 'ArrayList declaration', 'Collections', 'Declare an ArrayList. Add the required imports in your file if needed.', 'ArrayList<{{elementType}}> {{name}} = new ArrayList<>();', [type('elementType', 'Element type', 'String'), id('name', 'List name', 'items')]),
  module('hashmap-declaration', 'HashMap declaration', 'Collections', 'Declare a HashMap with the key and value types you specify.', 'HashMap<{{keyType}}, {{valueType}}> {{name}} = new HashMap<>();', [type('keyType', 'Key type', 'String'), type('valueType', 'Value type', 'Integer'), id('name', 'Map name', 'scores')]),
  module('hashset-declaration', 'HashSet declaration', 'Collections', 'Declare a HashSet. Add the required imports in your file if needed.', 'HashSet<{{elementType}}> {{name}} = new HashSet<>();', [type('elementType', 'Element type', 'String'), id('name', 'Set name', 'uniqueNames')]),
  module('iterator', 'Iterator', 'Collections', 'Create an iterator loop using the collection and variable names you provide.', 'Iterator<{{elementType}}> {{iteratorName}} = {{collection}}.iterator();\nwhile ({{iteratorName}}.hasNext()) {\n    {{elementType}} {{itemName}} = {{iteratorName}}.next();\n    \n}\n', [type('elementType', 'Element type', 'String'), id('iteratorName', 'Iterator variable', 'iterator'), expr('collection', 'Collection', 'items', 'Enter the collection expression explicitly.'), id('itemName', 'Item variable', 'item')])
]

export const getModulesByCategory = (category: ModuleCategory): CodeModule[] =>
  javaModules.filter((item) => item.category === category)
