import { LevelNode } from './proto';

type StartingWith<Type, Prefix extends string> = {
	[Key in Extract<keyof Type, `${Prefix}${string}`>]: Type[Key];
};

type KeyMapping<Type, Key extends string> = StartingWith<Required<Type>, Key>;

type Exact<T, U> = [T] extends [U] ? ([U] extends [T] ? true : false) : false;

type PropsStartingWith<T, Prefix extends string> = T[Extract<keyof T, `${Prefix}${string}`>];

type KeysOfType<Type, SubType, Key extends string> = {
	[K in keyof KeyMapping<Type, Key>]: Exact<Required<SubType>, Required<KeyMapping<Type, Key>[K]>> extends true
		? K
		: never;
}[keyof KeyMapping<Type, Key>];

export type LevelNodeWith<T> = LevelNode & Record<KeysOfType<LevelNode, T, 'levelNode'>, T>;
export type LevelNodeTypes = NonNullable<PropsStartingWith<LevelNode, 'levelNode'>>;

export type LevelNodeKey = keyof KeyMapping<LevelNode, 'levelNode'>;
export type LevelNodeTypeFor<K extends LevelNodeKey> = KeyMapping<LevelNode, 'levelNode'>[K];

export type LevelNodeWithAny = {
	[K in LevelNodeKey]: LevelNodeWith<LevelNodeTypeFor<K>>;
}[LevelNodeKey];

export function isLevelNode(node: LevelNode): node is LevelNodeWithAny {
	return Object.entries(node).some(([k, v]) => k.startsWith('levelNode') && !!v);
}
