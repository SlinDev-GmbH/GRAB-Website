import App from '@/App.vue';
import imageStampOk from '@/assets/icons/checkmark.svg';
import imageReport from '@/assets/icons/report.svg';
import imageFavorite from '@/assets/icons/star_off.svg';
import imageFavorited from '@/assets/icons/star_on.svg';
import replayProto from '@/assets/proto/replay.proto?raw';
import ToastNotifier from '@/components/ToastNotifier.vue';
import { ApproveLevelRequest } from '@/requests/levels/ApproveLevelRequest.js';
import { DownloadLevelRequest } from '@/requests/levels/DownloadLevelRequest.js';
import { GetBestTimeReplayRequest } from '@/requests/levels/GetBestTimeReplayRequest.js';
import { GetLevelDetailsRequest, LevelDetails, LevelObjectInfo } from '@/requests/levels/GetLevelDetailsRequest.js';
import { GetLevelLeaderboardRequest, LeaderboardEntry } from '@/requests/levels/GetLevelLeaderboardRequest.js';
import { GetLevelReplayRequest } from '@/requests/levels/GetLevelReplayRequest.js';
import { GetLevelReportInfoRequest } from '@/requests/levels/GetLevelReportInfoRequest.js';
import { GetLevelStatisticsRequest } from '@/requests/levels/GetLevelStatisticsRequest.js';
import { HideLevelRequest } from '@/requests/levels/HideLevelRequest.js';
import { RemoveLevelFromVerificationQueueRequest } from '@/requests/levels/RemoveLevelFromVerificationQueueRequest.js';
import { RemoveLevelRecordRequest } from '@/requests/levels/RemoveLevelRecordRequest.js';
import { ReportLevelRequest } from '@/requests/levels/ReportLevelRequest.js';
import { SetLevelTagsRequest } from '@/requests/levels/SetLevelTagsRequest.js';
import { GetLevelBrowserRequest } from '@/requests/lists/GetLevelBrowserRequest.js';
import { SetIsCreatorRequest } from '@/requests/roles/SetIsCreatorRequest.js';
import { ModerationActionRequest } from '@/requests/users/ModerationActionRequest.js';
import { RemoveUserFavoritesRequest } from '@/requests/users/RemoveUserFavoritesRequest.js';
import { ResetReportsRequest } from '@/requests/users/ResetReportsRequest.js';
import { SetUserFavoritesRequest } from '@/requests/users/SetUserFavoritesRequest.js';
import { useUserStore } from '@/stores/user';
import { useViewerStore } from '@/stores/viewer';
import { LevelNodeStart } from '@grab/level-format/proto.js';
import { load_root } from '@grab/level-format/root.js';
import { LevelData, LevelLoader, LevelNodeObject } from '@grab/level-loader/LevelLoader';
import { inflate } from 'pako';
import { createPinia } from 'pinia';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';
import * as protobuf from 'protobufjs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { createApp } from 'vue';
import { FreeControls } from './free_controls.js';

let userID: string | undefined = undefined;

// scene
let clock: THREE.Clock;
let camera: THREE.PerspectiveCamera;
let scene: THREE.Scene;
let renderer: THREE.WebGLRenderer;
let controls: FreeControls;
// state
let isFogEnabled = true;
let isSliderDragging = false;
let isSliderPlaying = true;
let showTriggers = false;
let showCode = false;
let showSound = false;
let showLight = false;
// leaderboard
let removedTimes: [string, HTMLDivElement][] = [];
// image upload
let imageBlob: Blob | null;
let level: LevelData;
// replays
let replayRoot: protobuf.Root | undefined = undefined;
const replayCache: Record<string, Replay> = {};
let replayPath: THREE.Object3D | undefined = undefined;
let replayLoading = false;

// Get and check all elements at the start

type Entry = [string, string];

type UniqueKeys<T extends Entry[], Seen extends string = never> = T extends [
	infer Head extends Entry,
	...infer Tail extends Entry[],
]
	? Head[0] extends Seen
		? never
		: UniqueKeys<Tail, Seen | Head[0]>
	: unknown;

function getElements<const T extends Entry[]>(elements: T & UniqueKeys<T>): { [K in T[number] as K[0]]: HTMLElement } {
	return Object.fromEntries(elements.map(([key, id]) => [key, document.getElementById(id)!])) as {
		[K in T[number] as K[0]]: HTMLElement;
	};
}

const E = getElements([
	['titleLabel', 'title'],
	['tagsLabel', 'tags'],
	['creatorsLabel', 'creators'],
	['descriptionLabel', 'description'],
	['complexityLabel', 'complexity'],
	['checkpointsLabel', 'checkpoints'],
	['dateLabel', 'date'],
	['fullscreenButton', 'fullscreen'],
	['listButtons', 'listButtons'],
	['nextButton', 'nextListItem'],
	['prevButton', 'prevListItem'],
	['currentListItem', 'currentListItem'],
	['totalListItems', 'totalListItems'],
	['tagButton', 'tagButton'],
	['tagMenu', 'tagMenu'],
	['tagMenuInner', 'tagMenuInner'],
	['moderationContainer', 'moderationcontainer'],
	['signTextContainer', 'signs-container'],
	['verifyButton', 'verifyButton'],
	['unverifyButton', 'unverifyButton'],
	['verifySkipButton', 'verifySkipButton'],
	['verifySkipSuccessButton', 'verifySkipSuccessButton'],
	['triggersButton', 'triggersButton'],
	['hideContainer', 'hidecontainer'],
	['hideButton', 'hideButton'],
	['hideReasonSelect', 'hideReason'],
	['approveButton', 'approveButton'],
	['reportElement', 'reports'],
	['reportTitle', 'reportsTitle'],
	['reportsElement', 'reports'],
	['creatorButton', 'make-creator-button'],
	['sublevelContainer', 'sublevels-container'],
	['sublevelsTitle', 'sublevels-title'],
	['goToStartLabel', 'startButton'],
	['goToFinishLabel', 'finishButton'],
	['animationSlider', 'animation-controls'],
	['timeSlider', 'time-slider'],
	['leaderboardTitle', 'leaderboard-title'],
	['scheduleForDeletion', 'scheduled_for_deletion'],
	['detailsContainer', 'main-details'],
	['thumbContainer', 'thumb-container'],
	['difficultyLabel', 'difficulty'],
	['totalFinishedLabel', 'total finished count'],
	['playersFinishedLabel', 'players finished count'],
	['playersLikedLabel', 'players liked count'],
	['timeLabel', 'average time'],
	['favoriteButton', 'favoriteButton'],
	['unfavoriteButton', 'unfavoriteButton'],
	['reportButton', 'reportButton'],
	['backButton', 'back-button'],
	['copyButton', 'copy-button'],
	['locationButton', 'location-button'],
	['downloadButton', 'download-button'],
	['fogButton', 'fog-button'],
	['lightsButton', 'lights-button'],
	['playPauseContainer', 'play-pause'],
	['pauseButton', 'pause'],
	['playButton', 'play'],
	['leaderboardButton', 'leaderboard-button'],
	['leaderboardCloseButton', 'leaderboard-close'],
	['leaderboard', 'leaderboard'],
	['leaderboardContent', 'leaderboard-content'],
	['overlayContainer', 'overlay'],
	['applyLeaderboardModificationsButton', 'applyLeaderboardModifications'],
	['imageContext', 'popup-thumbnail'],
	['imagePreview', 'popup-report-image'],
	['setImageBtn', 'report-set-image'],
	['takeImageBtn', 'report-take-image'],
	['queryContainer', 'leaderboard-query-container'],
	['queryInput', 'leaderboard-query-input'],
	['queryButton', 'leaderboard-query-button'],
	['leaderboardExtraContent', 'leaderboard-extra-content'],
	['reasonSelector', 'popup-reason'],
	['dialog2', 'popup-2'],
	['titleElement2', 'popup-title-2'],
	['descriptionElement2', 'popup-description-2'],
	['closeButton2', 'popup-button-cancel-2'],
	['okButton2', 'popup-button-ok-2'],
	['dialog1', 'popup'],
	['titleElement1', 'popup-title'],
	['descriptionElement1', 'popup-description'],
	['closeButton1', 'popup-button-cancel'],
	['okButton1', 'popup-button-ok'],
] as const);

setupToast();

const pinia = createPinia();
pinia.use(piniaPluginPersistedstate);
const app = createApp(App);
app.use(pinia);

const userStore = useUserStore(pinia);
const viewerStore = useViewerStore(pinia);

if (!Object.values(E).every(Boolean)) {
	window.toast('Page load failed', 'error');
} else {
	void init();
}

async function init() {
	// do first so they work even when the page is broken

	document.addEventListener('pointerlockchange', pointerLockChanged, false);
	E.backButton.addEventListener('click', backButtonPressed);
	E.copyButton.addEventListener('click', copyLevelURLPressed);

	// load level details

	const urlParams = new URLSearchParams(window.location.search);
	let levelIdentifier = urlParams.get('level');

	if (!levelIdentifier) {
		badLevel('INVALID IDENTIFIER');
		return;
	}

	const detailResponseBody = await GetLevelDetailsRequest(levelIdentifier);
	if (!detailResponseBody) {
		badLevel('INVALID IDENTIFIER');
		return;
	}

	if (detailResponseBody.hidden === true && !userStore.isSuperModerator) {
		badLevel('NOT AVAILABLE');
		return;
	}

	const levelIdentifierParts = levelIdentifier.split(':');
	if (levelIdentifierParts.length != 2 && levelIdentifierParts.length != 3) {
		badLevel('INVALID IDENTIFIER');
		return;
	}

	if (levelIdentifierParts.length !== 3) {
		const identifier_parts = detailResponseBody.data_key.split(':');
		identifier_parts.splice(0, 1);
		levelIdentifier = identifier_parts.join(':');
	}

	userID = levelIdentifierParts[0]!;

	console.log(levelIdentifierParts);

	const responseBody = await DownloadLevelRequest(levelIdentifier);
	if (!responseBody) return;

	// load level and scene

	const formattedBuffer = new Uint8Array(responseBody);
	const loaderOptions = {
		// defaults
		renderSky: true,
		useSceneLighting: true,
		useLevelLights: viewerStore.lightsEnabled,
		applyFog: true,
		renderParticles: true,
		prewarmParticlesOnLoad: false,
		// verifiers see more that may be useful
		renderSignText: userStore.isVerifier,
		renderStartArrow: userStore.isVerifier,
		useSublevelTriggerMaterial: userStore.isVerifier,
		// defaults
		nodes: {},
	};

	window._levelLoader ??= new LevelLoader(load_root(), loaderOptions);
	window._levelLoader.config(loaderOptions);
	level = await window._levelLoader.load(formattedBuffer);

	scene = new THREE.Scene();
	scene.add(level.scene);

	// clock

	clock = new THREE.Clock();

	// renderer

	THREE.ColorManagement.enabled = true;
	renderer = new THREE.WebGLRenderer({
		antialias: true,
		preserveDrawingBuffer: true,
	});
	renderer.setSize(window.innerWidth, window.innerHeight);
	renderer.setPixelRatio(window.devicePixelRatio);
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.setClearColor(new THREE.Color(143.0 / 255.0, 182.0 / 255.0, 221.0 / 255.0), 1.0);
	renderer.setAnimationLoop(animation);
	renderer.domElement.id = 'canvas';
	document.body.appendChild(renderer.domElement);
	renderer.domElement.onclick = async function () {
		await renderer.domElement.requestPointerLock();
	};

	// controls

	camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 5000);
	controls = new FreeControls(camera, renderer.domElement);

	// setup UI

	let is_verified = detailResponseBody.tags?.includes('ok');
	let defaultSpawn: LevelNodeObject<LevelNodeStart> | null = null;
	const namedSpawns = level.nodes.namedSpawns;
	const requestedSpawnPoint = urlParams.get('spawnPoint');
	const { list, listIndex, favoriteLevels } = userStore;

	E.fullscreenButton.onclick = openFullscreen;

	if (detailResponseBody.tags?.length) {
		detailResponseBody.tags.forEach((tag) => {
			if (tag !== 'ok') {
				E.tagsLabel.innerHTML += '<span class="tag">' + tag + '</span>';
			}
		});
	}

	if (list.length > 0 && listIndex != null) {
		if (listIndex === list.length - 1) {
			E.nextButton.style.display = 'none';
		}
		if (listIndex === 0) {
			E.prevButton.style.display = 'none';
		}

		E.currentListItem.innerHTML = String(listIndex + 1);
		E.totalListItems.innerHTML = String(list.length);

		let nextListItem: LevelDetails | LevelObjectInfo | undefined = list[listIndex + 1];
		let previousListItem: LevelDetails | LevelObjectInfo | undefined = list[listIndex - 1];
		if (nextListItem && 'object_info' in nextListItem) {
			nextListItem = nextListItem.object_info;
		}
		if (previousListItem && 'object_info' in previousListItem) {
			previousListItem = previousListItem.object_info;
		}

		E.nextButton.addEventListener('click', function () {
			if (nextListItem) {
				location.href = '/levels/viewer/?level=' + nextListItem.identifier;
				userStore.setListIndex(listIndex + 1);
			}
		});
		E.prevButton.addEventListener('click', function () {
			if (previousListItem) {
				location.href = '/levels/viewer/?level=' + previousListItem.identifier;
				userStore.setListIndex(listIndex - 1);
			}
		});

		document.addEventListener('keydown', function (event) {
			if (event.key === '2' && nextListItem) {
				location.href = '/levels/viewer/?level=' + nextListItem.identifier;
				userStore.setListIndex(listIndex + 1);
			} else if (event.key === '1' && previousListItem) {
				location.href = '/levels/viewer/?level=' + previousListItem.identifier;
				userStore.setListIndex(listIndex - 1);
			}
		});

		if (
			(nextListItem && document.referrer.includes(nextListItem.identifier)) ||
			(previousListItem && document.referrer.includes(previousListItem.identifier)) ||
			(document.referrer.includes('levels') && !document.referrer.includes('viewer'))
		) {
			E.listButtons.style.display = 'flex';
		}
	}

	if (userStore.isLoggedIn && userStore.isVerifier) {
		let levelUserTags: string[] = [];
		if (detailResponseBody.tags?.length) {
			levelUserTags = detailResponseBody.tags;
		}

		E.tagButton.style.display = 'block';
		E.tagButton.addEventListener('click', () => {
			void (async () => {
				E.tagMenuInner.innerHTML = '';
				const levelBrowser = await GetLevelBrowserRequest();
				const tags = levelBrowser?.tags ?? [];
				const tagCheckboxes: HTMLInputElement[] = [];
				for (const tag of tags) {
					const tagDiv = document.createElement('div');

					const checkbox = document.createElement('input');
					checkbox.type = 'checkbox';
					checkbox.id = `tag-${tag}`;
					checkbox.name = `tag-${tag}`;
					tagDiv.appendChild(checkbox);

					checkbox.addEventListener('change', () => {
						if (checkbox.checked) {
							let currentChecked = 0;
							for (const box of tagCheckboxes) {
								if (box.checked) {
									currentChecked++;
								}
							}
							if (currentChecked > 2) {
								checkbox.checked = false;
							}
						}
					});

					const label = document.createElement('label');
					label.innerHTML = tag;
					label.htmlFor = `tag-${tag}`;
					tagDiv.appendChild(label);

					tagCheckboxes.push(checkbox);
					E.tagMenuInner.appendChild(tagDiv);

					if (levelUserTags.includes(tag)) {
						checkbox.checked = true;
					}
				}
				const tagCount = tagCheckboxes.length;
				if (tagCount % 3 !== 0) {
					for (let i = 1; i < tagCount % 3; i++) {
						E.tagMenuInner.appendChild(document.createElement('div'));
					}
				}
				const cancelTagsButton = document.createElement('button');
				cancelTagsButton.id = 'cancelTagsButton';
				cancelTagsButton.innerHTML = 'Cancel';
				E.tagMenuInner.appendChild(cancelTagsButton);
				cancelTagsButton.addEventListener('click', () => {
					E.tagMenu.style.display = 'none';
				});

				E.tagMenuInner.appendChild(document.createElement('div'));

				const submitTagsButton = document.createElement('button');
				submitTagsButton.id = 'submitTagsButton';
				submitTagsButton.innerHTML = 'Submit Tags';
				E.tagMenuInner.appendChild(submitTagsButton);
				submitTagsButton.addEventListener('click', () => {
					void (async () => {
						levelUserTags = tagCheckboxes
							.filter((checkbox) => checkbox.checked)
							.map((checkbox) => checkbox.name.split('-')[1]!);
						const success = await SetLevelTagsRequest(
							levelIdentifier,
							is_verified ? ['ok'] : [],
							levelUserTags,
						);
						if (success) {
							E.tagMenu.style.display = 'none';
						}
					})();
				});

				E.tagMenu.style.display = 'grid';
			})();
		});
	}

	if (userStore.isVerifier === true) {
		E.triggersButton.style.display = 'block';
		E.triggersButton.addEventListener('click', () => {
			showTriggers = !showTriggers;
			showCode = !showCode;
			showSound = !showSound;
			showLight = !showLight;

			scene.traverse((node) => {
				if (node instanceof THREE.Mesh) {
					if (node.userData.isTrigger) {
						node.visible = showTriggers;
					}
					if (node.userData.isGASM) {
						node.visible = showCode;
					}
					if (node.userData.isSound) {
						node.visible = showSound;
					}
					if (node.userData.isLight) {
						node.visible = showLight;
					}
				}
			});
		});

		E.verifyButton.style.display = 'block';
		E.unverifyButton.style.display = 'none';
		if (userStore.getListType() === 'tab_verify_queue') {
			E.verifySkipButton.style.display = 'block';
		}
		E.verifySkipSuccessButton.style.display = 'none';
		if ('tags' in detailResponseBody && detailResponseBody.tags?.length) {
			for (const tag of detailResponseBody.tags) {
				if (tag === 'ok') {
					E.verifyButton.style.display = 'none';
					E.unverifyButton.style.display = 'block';
					break;
				}
			}
		}
		let isLoadingVerification = false;
		E.verifyButton.addEventListener('click', () => {
			void (async () => {
				if (isLoadingVerification) return;
				isLoadingVerification = true;

				const success = await SetLevelTagsRequest(levelIdentifier, ['ok'], null);
				if (success) {
					E.verifyButton.style.display = 'none';
					E.unverifyButton.style.display = 'block';
					is_verified = true;

					const queueSuccess = await RemoveLevelFromVerificationQueueRequest(levelIdentifier);
					if (queueSuccess) {
						E.verifySkipSuccessButton.style.display = 'block';
						E.verifySkipButton.style.display = 'none';
					}
				}

				isLoadingVerification = false;
			})();
		});
		E.unverifyButton.addEventListener('click', () => {
			void (async () => {
				if (isLoadingVerification) return;
				isLoadingVerification = true;

				const success = await SetLevelTagsRequest(levelIdentifier, [], null);
				if (success) {
					E.verifyButton.style.display = 'block';
					E.unverifyButton.style.display = 'none';
					is_verified = false;
				}

				isLoadingVerification = false;
			})();
		});
		let wasSkipped = false;
		E.verifySkipButton.addEventListener('click', () => {
			void (async () => {
				if (wasSkipped) return;
				wasSkipped = true;
				const queueSuccess = await RemoveLevelFromVerificationQueueRequest(levelIdentifier);
				if (queueSuccess) {
					E.verifySkipSuccessButton.style.display = 'block';
					E.verifySkipButton.style.display = 'none';
				}
			})();
		});
	}

	if (userStore.isSuperModerator) {
		E.hideContainer.style.display = 'block';
		E.hideButton.addEventListener('click', () => {
			void (async () => {
				const reason = (E.hideReasonSelect as HTMLInputElement).value;

				let noPunish = reason === 'no_punish';

				if (reason === 'level_tips') {
					if ('creation_timestamp' in detailResponseBody) {
						const timestamp = detailResponseBody.creation_timestamp ?? 0;
						const banDate = new Date('April 15, 2024 00:00:00');
						if (timestamp < banDate.getTime()) {
							noPunish = true;
						}
					}
				}

				const success = await HideLevelRequest(levelIdentifier);
				if (success) {
					if (noPunish) {
						E.hideContainer.style.display = 'none';
					} else {
						const actionSuccess = await ModerationActionRequest(levelIdentifierParts[0]!, reason);
						if (actionSuccess) {
							E.hideContainer.style.display = 'none';
						}
						await ResetReportsRequest(levelIdentifierParts[0]!);
					}
				}
			})();
		});

		E.approveButton.addEventListener('click', () => {
			void (async () => {
				const success = await ApproveLevelRequest(levelIdentifier);
				if (success) {
					E.hideContainer.style.display = 'none';
				}
			})();
		});

		const reports_data = await GetLevelReportInfoRequest(levelIdentifier);
		if (reports_data?.object_info) {
			E.reportElement.style.display = 'block';
			E.reportTitle.innerText += `${reports_data.reported_score} (${reports_data.reported_count})`;
			const reports_data_filtered = Object.entries(reports_data).filter(([key]) =>
				key.includes('reported_score_'),
			);
			for (const report of reports_data_filtered) {
				E.reportsElement.innerHTML += `${report[0].slice(15)}:${report[1]}<br>`;
			}
		}

		if (reports_data?.images) {
			for (const image of reports_data.images) {
				const moderationImageElement = document.createElement('div');
				const img = document.createElement('img');
				img.src = 'https://grab-images.slin.dev/' + image.key;
				moderationImageElement.appendChild(img);

				moderationImageElement.addEventListener('click', () => {
					console.log(image.camera_position);
					camera.position.set(image.camera_position[0], image.camera_position[1], image.camera_position[2]);
					const quaternion = new THREE.Quaternion();
					quaternion.x = image.camera_rotation[0];
					quaternion.y = image.camera_rotation[1];
					quaternion.z = image.camera_rotation[2];
					quaternion.w = image.camera_rotation[3];

					const euler = new THREE.Euler().setFromQuaternion(quaternion, 'XYZ');
					controls.eulerVector.x = euler.x;
					controls.eulerVector.y = euler.y;
					controls.updateRotationVector();
				});
				E.moderationContainer.appendChild(moderationImageElement);
			}
		}

		E.creatorButton.style.display = 'block';
		E.creatorButton.addEventListener('click', () => {
			void SetIsCreatorRequest(levelIdentifierParts[0]!, true);
		});
	}

	// sublevel triggers
	for (const object of level.nodes.levelNodeTrigger) {
		const node = object.userData.node;

		if (userStore.isVerifier && node.levelNodeTrigger.triggerTargets) {
			for (const target of node.levelNodeTrigger.triggerTargets) {
				if (target.triggerTargetSubLevel?.levelIdentifier) {
					const sublevelData = target.triggerTargetSubLevel.levelIdentifier;
					const sublevelParts = sublevelData.split(':');
					let sublevelTimestamp;

					if (sublevelParts[0] === 'community' && sublevelParts.length >= 3) {
						sublevelTimestamp = sublevelParts[2];
					} else if (sublevelParts.length >= 2) {
						sublevelTimestamp = sublevelParts[1];
					}

					if (sublevelTimestamp && userID) {
						E.sublevelsTitle.style.display = 'flex';
						const sublevelElement = document.createElement('a');
						sublevelElement.className = 'sublevel-button';

						const spawnPointName = target.triggerTargetSubLevel.spawnPoint;

						if (spawnPointName && spawnPointName.length > 0) {
							sublevelElement.textContent = spawnPointName;
						} else {
							sublevelElement.textContent = 'Default';
						}

						let newLevelParam = `?level=${userID}:${sublevelTimestamp}`;
						if (spawnPointName) {
							newLevelParam += `&spawnPoint=${spawnPointName}`;
						}
						sublevelElement.href = `${location.origin}${location.pathname}${newLevelParam}`;
						E.sublevelContainer.appendChild(sublevelElement);
					}
				}
			}
		}
	}

	// default spawn point
	if (level.nodes.defaultSpawn) {
		defaultSpawn = level.nodes.defaultSpawn;
		E.goToStartLabel.innerHTML = 'To Start';
		E.goToStartLabel.style.cursor = 'pointer';
		E.goToStartLabel.onclick = function () {
			if (defaultSpawn) {
				camera.position.set(defaultSpawn.position.x, defaultSpawn.position.y + 2.0, defaultSpawn.position.z);
				const euler = new THREE.Euler().setFromQuaternion(defaultSpawn.quaternion, 'YXZ');
				controls.eulerVector.x = 0;
				controls.eulerVector.y = euler.y;
				controls.updateRotationVector();
			}
		};
	}

	// sublevel spawn point
	if (requestedSpawnPoint && namedSpawns[requestedSpawnPoint]) {
		const spawnData = namedSpawns[requestedSpawnPoint];
		const spawnButton = document.createElement('button');
		spawnButton.id = 'sublevelStartButton';
		spawnButton.innerHTML = 'To ' + requestedSpawnPoint;
		spawnButton.onclick = function () {
			camera.position.set(spawnData.position.x, spawnData.position.y + 2.0, spawnData.position.z);
			const euler = new THREE.Euler().setFromQuaternion(spawnData.quaternion, 'YXZ');
			controls.eulerVector.x = 0;
			controls.eulerVector.y = euler.y;
			controls.updateRotationVector();
		};
		E.goToStartLabel.after(' ', spawnButton);
	}

	// finish
	if (level.nodes.levelNodeFinish[0]) {
		const object = level.nodes.levelNodeFinish[0];

		E.goToFinishLabel.innerHTML = 'To Finish';
		E.goToFinishLabel.style.cursor = 'pointer';

		E.goToFinishLabel.onclick = function () {
			camera.position.set(object.position.x, object.position.y + 2.0, object.position.z);
		};
	}

	// signs
	if (userStore.isModerator) {
		for (const [i, object] of Object.entries(level.nodes.levelNodeSign)) {
			const node = object.userData.node;

			const signText = node.levelNodeSign.text;

			if (signText) {
				const euler = new THREE.Euler().setFromQuaternion(object.quaternion, 'XYZ');
				const signTextElement = document.createElement('div');
				const signTextNode = document.createTextNode('Sign ' + i + ': ' + signText);
				signTextElement.appendChild(signTextNode);
				signTextElement.onclick = function () {
					controls.eulerVector.x = 0;
					controls.eulerVector.y = euler.y;
					controls.updateRotationVector();

					const offset = new THREE.Vector3(0, 0, 1);
					if (object.parent?.quaternion) offset.applyQuaternion(object.parent.quaternion);
					offset.applyQuaternion(object.quaternion);

					const signPos = new THREE.Vector3(0, 0, 0);
					signPos.copy(object.position);
					if (object.parent?.position) signPos.add(object.parent.position);
					camera.position.copy(signPos);
					camera.position.add(offset);
				};
				E.signTextContainer.appendChild(signTextElement);
			}
		}
	}

	// slider
	if (level.nodes.animated.length > 0) {
		E.animationSlider.style.display = 'flex';
		for (const object of level.nodes.animated) {
			const anim = object.userData.animation;
			if (!anim) continue;
			const animationFrames = (anim.frames ??= []);
			const endTime = animationFrames[animationFrames.length - 1]!.time ?? 0;
			if (parseInt((E.timeSlider as HTMLInputElement).max) < endTime) {
				(E.timeSlider as HTMLInputElement).max = `${endTime}`;
			}
		}
	}

	const cameraPositionFromUrl = urlParams.get('camera_position');
	const cameraRotationFromUrl = urlParams.get('camera_rotation');

	if (cameraPositionFromUrl && cameraRotationFromUrl) {
		const cameraPosition = cameraPositionFromUrl.split(',').map(parseFloat);
		const cameraRotation = cameraRotationFromUrl.split(',').map(parseFloat);
		camera.position.set(cameraPosition[0]!, cameraPosition[1]!, cameraPosition[2]!);
		controls.eulerVector.x = cameraRotation[0]!;
		controls.eulerVector.y = cameraRotation[1]!;
		controls.updateRotationVector();
	} else if (requestedSpawnPoint && namedSpawns[requestedSpawnPoint]) {
		const spawnData = namedSpawns[requestedSpawnPoint];
		camera.position.set(spawnData.position.x, spawnData.position.y + 2.0, spawnData.position.z);
		const euler = new THREE.Euler().setFromQuaternion(spawnData.quaternion, 'YXZ');
		controls.eulerVector.x = 0;
		controls.eulerVector.y = euler.y;
		controls.updateRotationVector();
	} else if (defaultSpawn) {
		camera.position.set(defaultSpawn.position.x, defaultSpawn.position.y + 2.0, defaultSpawn.position.z);
		const euler = new THREE.Euler().setFromQuaternion(defaultSpawn.quaternion, 'YXZ');
		controls.eulerVector.x = 0;
		controls.eulerVector.y = euler.y;
		controls.updateRotationVector();
	} else {
		camera.position.set(0, 2, 0);
	}

	const titleFormattingNode = document.createElement('b');
	E.titleLabel.appendChild(titleFormattingNode);
	const titleNode = document.createTextNode(level.level.title ?? '');
	titleFormattingNode.appendChild(titleNode);

	const leaderboardTitleNode = document.createElement('b');
	E.leaderboardTitle.appendChild(leaderboardTitleNode);
	leaderboardTitleNode.appendChild(document.createTextNode(level.level.title ?? ''));

	if (detailResponseBody.scheduled_for_deletion) {
		E.scheduleForDeletion.style.display = 'flex';
	}

	const creatorsFormattingNode = document.createElement('i');
	E.creatorsLabel.appendChild(creatorsFormattingNode);
	const creatorsNode = document.createTextNode('by ' + level.level.creators);
	creatorsFormattingNode.appendChild(creatorsNode);

	const descriptionNode = document.createTextNode(level.level.description ?? '');
	E.descriptionLabel.appendChild(descriptionNode);
	const complexityNode = document.createTextNode('complexity: ' + level.complexity);
	E.complexityLabel.title = String(level.level.complexity ?? 0);
	E.complexityLabel.appendChild(complexityNode);
	const checkpointsNode = document.createTextNode('checkpoints: ' + level.level.maxCheckpointCount);
	E.checkpointsLabel.appendChild(checkpointsNode);

	const creationDate = new Date(detailResponseBody.creation_timestamp ?? 0);
	const updatedDate = new Date(detailResponseBody.update_timestamp ?? 0);
	const dateString = 'created: ' + creationDate.toDateString();
	const dateNode = document.createTextNode(dateString);
	E.dateLabel.appendChild(dateNode);
	if (creationDate.toDateString() !== updatedDate.toDateString()) {
		const updateNode = document.createTextNode('updated: ' + updatedDate.toDateString());
		E.dateLabel.appendChild(document.createElement('br'));
		E.dateLabel.appendChild(updateNode);
	}
	if (detailResponseBody.moderator_tag_ok_timestamp && userStore.isModerator) {
		const verificationDate = new Date(detailResponseBody.moderator_tag_ok_timestamp);
		const verifiedDateString = 'Verification Date: ' + verificationDate.toDateString();
		const verifiedDateNode = document.createTextNode(verifiedDateString);
		E.dateLabel.appendChild(document.createElement('br'));
		E.dateLabel.appendChild(verifiedDateNode);
	}

	//Show OK stamp on levels that have the tag
	if (is_verified) {
		const stamp = document.createElement('img');
		stamp.className = 'info-stamp-ok';
		stamp.src = imageStampOk;
		E.detailsContainer.prepend(stamp);
	}

	if (detailResponseBody.images?.thumb?.key.length) {
		const thumbnailImage = document.createElement('img');
		thumbnailImage.src = 'https://grab-images.slin.dev/' + detailResponseBody.images.thumb.key;
		thumbnailImage.className = 'previewImage';
		E.thumbContainer.prepend(thumbnailImage);
	}

	// difficulty
	let difficulty = detailResponseBody.statistics?.difficulty_string ?? 'unrated';
	if (difficulty === 'veryhard') difficulty = 'very hard';
	if (detailResponseBody.identifier === '29r46v7djliny6t4rzvq7:1654257963') difficulty = 'mountain';
	E.difficultyLabel.innerText = difficulty;
	E.difficultyLabel.classList.add('difficulty-' + difficulty.replaceAll(' ', '_'));

	// get level statistics
	const statisticsData = await GetLevelStatisticsRequest(levelIdentifier);
	if (statisticsData) {
		E.totalFinishedLabel.innerHTML =
			'total finished: <b>' +
			statisticsData.total_finished_count +
			' / ' +
			statisticsData.total_played_count +
			'</b>';

		E.playersFinishedLabel.innerHTML =
			'players finished: <b>' + statisticsData.finished_count + ' / ' + statisticsData.played_count + '</b>';

		E.playersLikedLabel.innerHTML =
			'players liked: <b>' + statisticsData.liked_count + ' / ' + statisticsData.rated_count + '</b>';

		statisticsData.average_time
			? (E.timeLabel.innerHTML =
					'average time: <b>' + Math.round(statisticsData.average_time * 100) / 100 + 's</b>')
			: (E.timeLabel.innerHTML = 'average time: <b>N/a</b>');
	}

	if (userStore.isLoggedIn) {
		const favoriteImg = document.createElement('img');
		favoriteImg.src = imageFavorite;
		E.favoriteButton.appendChild(favoriteImg);

		const unfavoritesButton = document.createElement('img');
		unfavoritesButton.src = imageFavorited;
		E.unfavoriteButton.appendChild(unfavoritesButton);

		if (favoriteLevels.includes(detailResponseBody.identifier)) {
			E.unfavoriteButton.style.display = 'flex';
		} else {
			E.favoriteButton.style.display = 'flex';
		}

		E.favoriteButton.addEventListener('click', () => {
			void (async () => {
				const success = await SetUserFavoritesRequest(levelIdentifier);
				if (success) {
					E.favoriteButton.style.display = 'none';
					E.unfavoriteButton.style.display = 'flex';
					favoriteLevels.push(detailResponseBody.identifier);
				}
			})();
		});

		E.unfavoriteButton.addEventListener('click', () => {
			void (async () => {
				const success = await RemoveUserFavoritesRequest(levelIdentifier);
				if (success) {
					E.favoriteButton.style.display = 'flex';
					E.unfavoriteButton.style.display = 'none';
					userStore.favoriteLevels.splice(userStore.favoriteLevels.indexOf(detailResponseBody.identifier), 1);
				}
			})();
		});

		const reportImg = document.createElement('img');
		reportImg.src = imageReport;
		E.reportButton.appendChild(reportImg);

		E.reportButton.style.display = 'flex';

		E.reportButton.addEventListener('click', () => {
			const reasonMapping = {
				sexual: 'Sexual Content / Genitals',
				violence: 'Detailed Violence',
				hatespeech: 'Offensive Language',
				loweffort: 'Very low effort level',
				tips: 'Asking for Tips',
				other: 'Other',
			};
			const onOk = async (value: string, image: BodyInit) => {
				await ReportLevelRequest(levelIdentifier, value, image);
			};
			showOptionsDialog('Report Level', 'Why should this level be removed?', reasonMapping, onOk);
		});
	}

	E.locationButton.addEventListener('click', copyLocationURLPressed);
	E.downloadButton.addEventListener('click', exportLevelAsGLB);
	E.fogButton.addEventListener('click', toggleFog);
	E.lightsButton.addEventListener('click', toggleLights);
	setLightsButtonLabel();

	window.addEventListener('resize', onWindowResize);

	E.timeSlider.addEventListener('input', () => {
		isSliderDragging = true;
	});
	E.timeSlider.addEventListener('mouseup', () => {
		isSliderDragging = false;
	});
	E.timeSlider.addEventListener('touchend', () => {
		isSliderDragging = false;
	});
	E.playPauseContainer.addEventListener('click', () => {
		isSliderPlaying = !isSliderPlaying;
		if (isSliderPlaying) {
			E.pauseButton.style.display = 'flex';
			E.playButton.style.display = 'none';
		} else {
			E.playButton.style.display = 'flex';
			E.pauseButton.style.display = 'none';
		}
	});

	E.leaderboardButton.addEventListener('click', openLeaderboard);
	E.leaderboardCloseButton.addEventListener('click', closeLeaderboard);
	E.overlayContainer.addEventListener('click', closeLeaderboard);
	E.applyLeaderboardModificationsButton.addEventListener('click', removeLeaderboardTimes);
}

function setupToast() {
	createApp(ToastNotifier).mount('#toast-root');
}

function badLevel(message: string) {
	E.titleLabel.innerHTML = `<b>${message}</b>`;
	E.creatorsLabel.innerHTML = '';
	E.descriptionLabel.innerHTML = '';
	E.complexityLabel.innerHTML = '';
	E.checkpointsLabel.innerHTML = '';
	E.dateLabel.innerHTML = '';
}

function showImageDialog(
	title: string,
	subtitle: string,
	_options: Record<string, string>,
	onOk: (value: string, image: BodyInit) => Promise<void>,
) {
	E.titleElement2.innerHTML = title;
	E.descriptionElement2.innerHTML = subtitle;
	E.okButton2.style.display = 'none';
	E.takeImageBtn.style.display = 'initial';

	function onClick() {
		E.dialog2.removeAttribute('open');
		void onOk((E.reasonSelector as HTMLInputElement).value, imageBlob!);
		E.setImageBtn.classList.remove('report-set-image');
	}

	if (!(E.imagePreview as HTMLImageElement).src.includes('@/assets/preview_image_placeholder.png')) {
		E.okButton2.style.display = 'initial';
		E.okButton2.onclick = onClick;
	}

	E.imageContext.addEventListener('click', function () {
		E.dialog2.removeAttribute('open');
		E.takeImageBtn.style.display = 'block';
	});

	E.takeImageBtn.addEventListener('click', function () {
		const tempCanvas = document.createElement('canvas');
		tempCanvas.width = 512;
		tempCanvas.height = 288;

		const ctx = tempCanvas.getContext('2d');
		if (!ctx) return;

		ctx.drawImage(document.getElementById('canvas') as HTMLCanvasElement, 0, 0, 512, 288);

		E.setImageBtn.classList.add('report-set-image');
		E.takeImageBtn.style.display = 'none';
		E.dialog2.setAttribute('open', 'open');
		E.okButton2.style.display = 'initial';

		tempCanvas.toBlob(function (blob) {
			(E.imagePreview as HTMLImageElement).src = URL.createObjectURL(blob!);
			imageBlob = blob;
			E.okButton2.onclick = onClick;
		});
	});

	if (!E.dialog2.hasAttribute('open')) {
		E.dialog2.setAttribute('open', 'open');
		E.closeButton2.onclick = function () {
			E.dialog2.removeAttribute('open');
			(E.reasonSelector as HTMLSelectElement).selectedIndex = 0;
		};
	}
}

function showOptionsDialog(
	title: string,
	subtitle: string,
	options: Record<string, string>,
	onOk: (value: string, image: BodyInit) => Promise<void>,
) {
	E.takeImageBtn.style.display = 'none';
	E.titleElement1.innerHTML = title;
	E.descriptionElement1.innerHTML = subtitle;

	E.reasonSelector.style.display = 'block';
	E.reasonSelector.innerHTML = '';

	const selectOption = document.createElement('option');
	selectOption.innerHTML = '- Select -';
	E.reasonSelector.appendChild(selectOption);
	for (const key in options) {
		const option = document.createElement('option');
		option.innerHTML = String(options[key]);
		option.value = key;
		E.reasonSelector.appendChild(option);
	}
	if (!E.dialog2.hasAttribute('open')) {
		// show the dialog
		E.dialog2.setAttribute('open', 'open');

		E.closeButton2.onclick = function () {
			E.dialog2.removeAttribute('open');
			(E.reasonSelector as HTMLSelectElement).selectedIndex = 0;
		};
		E.okButton2.onclick = function () {
			if ((E.reasonSelector as HTMLSelectElement).selectedIndex === 0) return; //Don't allow to report without a reason!
			E.dialog2.removeAttribute('open');
			showImageDialog('Report Thumbnail', 'Take a photo for the report in the map', options, onOk);
		};
	}
}

function onWindowResize() {
	const SCREEN_HEIGHT = window.innerHeight;
	const SCREEN_WIDTH = window.innerWidth;

	camera.aspect = SCREEN_WIDTH / SCREEN_HEIGHT;
	camera.updateProjectionMatrix();

	renderer.setSize(SCREEN_WIDTH, SCREEN_HEIGHT);
}

function animation() {
	const delta = clock.getDelta();

	if (isSliderDragging) {
		level.meta.time = parseInt((E.timeSlider as HTMLInputElement).value);
		level.update(0);
	} else if (isSliderPlaying) {
		(E.timeSlider as HTMLInputElement).value = String(level.meta.time + delta);
		level.update(delta);
	}

	controls.update(delta);
	renderer.render(scene, camera);
}

function toggleFog() {
	isFogEnabled = !isFogEnabled;
	const fogValue = isFogEnabled ? 1.0 : 0.0;
	E.fogButton.setAttribute('value', isFogEnabled ? 'Fog: On' : 'Fog: Off');

	scene.traverse(function (node) {
		if (node instanceof THREE.Mesh || node instanceof THREE.Points) {
			if (node.material instanceof THREE.ShaderMaterial && 'fogEnabled' in node.material.uniforms) {
				node.material.uniforms.fogEnabled.value = fogValue;
			}
		}
	});
}

function setLightsButtonLabel() {
	E.lightsButton.setAttribute('value', viewerStore.lightsEnabled ? 'Lights: On' : 'Lights: Off');
}

function toggleLights() {
	viewerStore.toggleLights();
	level.config.useLevelLights = viewerStore.lightsEnabled;
	setLightsButtonLabel();
}

function openFullscreen() {
	const elem = renderer.domElement;
	void elem.requestFullscreen();
	elem.style.width = '100%';
	elem.style.height = '100%';
}

function pointerLockChanged() {
	if (document.pointerLockElement === document.getElementById('canvas')) {
		controls.isMouseActive = true;
	} else {
		controls.isMouseActive = false;
	}
}

function backButtonPressed() {
	const newURL = new URL(String(window.location));
	newURL.pathname = '/levels';
	if (userID !== undefined) newURL.search = '?tab=tab_other_user&user_id=' + userID;
	else newURL.search = '';
	window.location.href = newURL.href;
}

function copyLevelURLPressed() {
	const urlParams = new URLSearchParams(window.location.search);
	const url = window.location.href.split('?')[0];
	const levelID = urlParams.get('level')!;
	void navigator.clipboard.writeText(url + '?level=' + levelID);
}

function copyLocationURLPressed() {
	const urlParams = new URLSearchParams(window.location.search);
	const url = window.location.href.split('?')[0];
	const levelID = urlParams.get('level');
	const cameraPosition = camera.position;
	const cameraRotation = controls.eulerVector;
	const positionString = `camera_position=${cameraPosition.x},${cameraPosition.y},${cameraPosition.z}`;
	const rotationString = `camera_rotation=${cameraRotation.x},${cameraRotation.y}`;
	const newUrl = `${url}?level=${levelID}&${positionString}&${rotationString}`;
	void navigator.clipboard.writeText(newUrl);
}

function saveDataAsFile(filename: string, data: Blob, contentType = 'application/octet-stream') {
	const blob = new Blob([data], { type: contentType });

	const elem = window.document.createElement('a');
	elem.href = window.URL.createObjectURL(blob);
	elem.download = filename;
	document.body.appendChild(elem);
	elem.click();
	document.body.removeChild(elem);
}

function exportLevelAsGLB() {
	const exporter = new GLTFExporter();
	exporter.parse(
		scene,
		(glb) => {
			const levelID = new URLSearchParams(window.location.search).get('level') ?? 'level';
			const sanitizedLevelID = levelID.replace(/[\\/:*?"<>|]/g, '_');
			saveDataAsFile(`${sanitizedLevelID}.glb`, glb as Blob, 'model/gltf-binary');
		},
		(err) => {
			console.error(err);
		},
		{ binary: true },
	);
}

function openLeaderboard() {
	E.overlayContainer.style.display = 'block';
	E.leaderboard.style.display = 'block';

	if (userStore.isModerator) {
		E.queryContainer.style.display = 'grid';
		E.queryInput.addEventListener('keydown', handleLeaderboardQuery);
		E.queryButton.addEventListener('click', handleLeaderboardQueryButton);
	}

	void loadLeaderboardData();
}

function handleLeaderboardQueryButton() {
	handleLeaderboardQuery({ code: 'Enter' }); // lol
}
function handleLeaderboardQuery(e: Pick<KeyboardEvent, 'code'>) {
	void (async () => {
		if (e.code !== 'Enter') return;

		const query = (E.queryInput as HTMLInputElement).value;
		const params = new URLSearchParams(window.location.search);
		const id = params.get('level');

		const entry = await GetBestTimeReplayRequest(id!, query);
		if (!entry) return;

		const row = buildLeaderboardCell(
			{
				...entry,
				user_name: query,
				user_id: query,
			},
			3,
		);
		E.leaderboardExtraContent.appendChild(row);

		const { replay_key } = entry;
		if (!replay_key) {
			window.toast('No replay key', 'error');
			return;
		}

		playReplay(replay_key);
	})();
}

function closeLeaderboard() {
	E.overlayContainer.style.display = 'none';
	E.leaderboard.style.display = 'none';
	removedTimes = [];
	E.applyLeaderboardModificationsButton.style.display = 'none';
	E.leaderboardContent.innerHTML = '';

	E.queryContainer.style.display = 'none';
	E.queryInput.removeEventListener('keydown', handleLeaderboardQuery);
	E.queryButton.removeEventListener('click', handleLeaderboardQueryButton);
}

async function loadLeaderboardData() {
	const urlParams = new URLSearchParams(window.location.search);
	const levelIdentifier = urlParams.get('level');
	const leadeboard = await GetLevelLeaderboardRequest(levelIdentifier!);
	if (leadeboard) {
		displayLeaderboardData(leadeboard);
	}
}

function buildLeaderboardCell(entry: LeaderboardEntry, decimals: number | undefined) {
	const row = document.createElement('div');
	row.className = 'leaderboard-row';
	if (entry.user_id == userID) {
		row.className += ' leaderboard-row-creator';
	}
	if (entry.user_id == userStore.userID) {
		row.className += ' leaderboard-row-self';
	}
	if (entry.is_verification) {
		row.className += ' leaderboard-row-verification';
	}

	if (entry.position !== undefined) {
		const position = document.createElement('div');
		position.className = 'leaderboard-position';
		position.textContent = String(entry.position + 1);
		row.appendChild(position);
	}

	const name = document.createElement('a');
	name.className = 'leaderboard-name';
	name.textContent = entry.user_name;
	name.href = `/levels?tab=tab_other_user&user_id=${entry.user_id}`;

	const time = document.createElement('div');
	time.className = 'leaderboard-time';
	let minutes = String(Math.floor(entry.best_time / 60));
	let seconds = (entry.best_time % 60).toFixed(decimals);
	if (Number(minutes) < 10) {
		minutes = '0' + minutes;
	}
	if (Number(seconds) < 10) {
		seconds = '0' + seconds;
	}
	time.textContent = minutes + ':' + seconds;

	if (entry.replay_key && userStore.isVerifier) {
		const replayButton = document.createElement('div');
		replayButton.className = 'replay-button';
		time.appendChild(replayButton);
		replayButton.addEventListener('click', () => {
			playReplay(entry.replay_key!);
		});
	}

	const button = document.createElement('button');
	button.className = 'leaderboard-button';
	button.innerHTML = '&times;';
	button.onclick = function () {
		for (let i = 0; i < removedTimes.length; i++) {
			if (removedTimes[i]![0] === entry.user_id) {
				removedTimes[i]![1].classList.remove('leaderboard-row-removed');
				removedTimes.splice(i, 1);
				E.applyLeaderboardModificationsButton.style.display = removedTimes.length > 0 ? 'block' : 'none';
				return;
			}
		}
		removedTimes.push([entry.user_id, row]);
		row.classList.add('leaderboard-row-removed');
		E.applyLeaderboardModificationsButton.style.display = 'block';
	};

	row.appendChild(name);
	row.appendChild(time);
	if (userStore.isModerator === true) row.appendChild(button);

	return row;
}

function displayLeaderboardData(data: LeaderboardEntry[]) {
	E.leaderboardContent.innerHTML = '';

	if (data.length === 0) {
		const placeholder = document.createElement('div');
		placeholder.className = 'leaderboard-placeholder';
		placeholder.innerHTML = 'No data yet!<br>Be the first to set a record!';
		E.leaderboardContent.appendChild(placeholder);
	} else {
		let maxDecimals = 0;
		data.forEach((entry) => {
			const decimals = entry.best_time.toString().split('.')[1];
			if (decimals) {
				maxDecimals = Math.max(maxDecimals, decimals.length);
			}
		});
		data.forEach((entry) => {
			const row = buildLeaderboardCell(entry, maxDecimals);
			E.leaderboardContent.appendChild(row);
		});
	}
}

interface Replay {
	frames: ReplayFrame[];
}

interface ReplayFrame {
	checkpoint?: { x?: number; y?: number; z?: number };
	position?: { x?: number; y?: number; z?: number };
}

function loadReplayProto() {
	replayRoot ??= protobuf.parse(replayProto).root;
	return Promise.resolve(replayRoot);
}

function playReplay(replayKey: string) {
	if (replayLoading) return;
	replayLoading = true;
	loadReplayProto()
		.then(async (root) => {
			const ReplayMessage = root.lookupType('COD.Replay.Replay');

			let replay = replayCache[replayKey];
			if (!replay) {
				const responseBody = await GetLevelReplayRequest(replayKey);
				if (responseBody) {
					const formattedBuffer = new Uint8Array(responseBody);
					const inflated = inflate(formattedBuffer);
					replay = ReplayMessage.decode(inflated) as unknown as Replay;
					replayCache[replayKey] = replay;
				}
			}

			if (replay) {
				const points = [];
				const colors = [];
				let attemptStart = 0;
				const trackRoute = () => {
					for (let i = attemptStart + 3; i < colors.length; i += 3) {
						colors[i] = 0;
						colors[i + 1] = 0;
						colors[i + 2] = 1;
					}
				};

				let didRespawn = false;
				let cx = 0,
					cy = 0,
					cz = 0;
				let x = 0,
					y = 0,
					z = 0;
				let r = 0.5,
					g = 0.5,
					b = 1;

				points.push(x, y, z);
				colors.push(r, g, b);

				for (const frame of replay.frames) {
					const checkpoint = frame.checkpoint;
					if (checkpoint) {
						cx = checkpoint.x ?? cx;
						cy = checkpoint.y ?? cy;
						cz = checkpoint.z ?? cz;
						trackRoute();
						attemptStart = colors.length;
					}

					const position = frame.position;
					if (position) {
						const nx = position.x ?? x;
						const ny = position.y ?? y;
						const nz = position.z ?? z;

						((r = 0.5), (g = 0.5), (b = 1));
						const nd = new THREE.Vector3(x, y, z).distanceTo(new THREE.Vector3(nx, ny, nz));
						const cd = new THREE.Vector3(nx, ny, nz).distanceTo(new THREE.Vector3(cx, cy, cz));
						if (didRespawn || (nd > 1 && cd < 2)) {
							((r = 0.3), (g = 0), (b = 0));
							didRespawn = !didRespawn;
							attemptStart = colors.length;
						}

						points.push(nx, ny, nz);
						colors.push(r, g, b);
						((x = nx), (y = ny), (z = nz));
					}
				}
				trackRoute();

				const pathMaterial = new THREE.LineBasicMaterial({ vertexColors: true });
				const pathGeometry = new THREE.BufferGeometry();
				pathGeometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
				pathGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

				if (replayPath) scene.remove(replayPath);
				replayPath = new THREE.Line(pathGeometry, pathMaterial);
				scene.add(replayPath);

				console.log(`Loaded ghost with ${points.length} frames`);
			}
		})
		.catch((err) => console.error(err))
		.finally(() => (replayLoading = false));
}

function removeLeaderboardTimes() {
	const urlParams = new URLSearchParams(window.location.search);
	const levelIdentifier = urlParams.get('level');

	for (const [userId, row] of removedTimes) {
		void RemoveLevelRecordRequest(levelIdentifier!, userId);
		row.remove();
	}

	removedTimes = [];
}
