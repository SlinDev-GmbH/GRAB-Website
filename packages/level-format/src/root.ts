import protobuf, { Root as PBRoot, Type } from 'protobufjs';
import definition from './assets/proto.proto?raw';
import { LevelNodeMaterial, LevelNodeShape } from './proto';
import { LevelNodeKey } from './util';

// raw protobuf definition of the vanilla game schema
export { definition };

// protobuf.Root with assumed
export type Root = PBRoot & {
	COD: {
		Level: {
			LevelNode: Type & {
				oneofs: {
					content: {
						fieldsArray: { name: LevelNodeKey }[];
						oneof: LevelNodeKey[];
					};
				};
			};
			LevelNodeMaterial: typeof LevelNodeMaterial;
			LevelNodeShape: typeof LevelNodeShape;
		};
	};
};

// parse a protobuf definition into a typed root
export function parse_root(def: string): Root {
	return protobuf.parse(def).root as Root;
}

// load the proto file
export function load_root(): Root {
	return parse_root(definition);
}
