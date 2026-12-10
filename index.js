/* eslint-disable camelcase */
/**
 * @typedef {Object} FlowRendererOptions
 * @property {boolean} [gridLines=true] - Whether to display grid lines on the flow diagram. Defaults to true.
 * @property {boolean} [zoom=true] - Whether to enable zooming on the flow diagram. Defaults to true.
 * @property {boolean} [images=true] - Whether to display images on the flow diagram. Defaults to true.
 * @property {boolean} [linkLines=false] - Whether to display link lines on the flow diagram. Defaults to false.
 * @property {boolean} [labels=true] - Whether to display labels on the flow diagram. Defaults to true.
 * @property {boolean} [autoZoom=true] - Whether to automatically zoom the diagram to fit the container. Depends on zoom option being true. Defaults to true.
 * @property {boolean} [autoScroll=true] - Whether to automatically scroll the diagram to the top leftmost node. Defaults to true.
 * @property {DOMTokenList|string} [scope="flow-renderer"] - A CSS scope class for the parent of the SVG. Defaults to 'flow-renderer'.
 * @property {Array<Object>} flowId - The specific flow(s) to render. If not provided, all flows will be rendered.
 * @property {HTMLElement} container - The container div where the SVG diagram and controls will be rendered.
 * @property {Document} document - The document object to use for creating SVG elements. Defaults to the global document object.
 * @property {boolean} [persistentHighlight=false] - When true, highlighted nodes and tabs stay highlighted until the next highlight() or clearHighlight() call. When false (default), highlights auto-clear after 10 seconds.
 * @property {boolean} [allChanges=false] - When true, compare() returns change entries for all differing properties including position-only nodes. When false (default), position-only changes skip the full property diff.
 */

/**
 * @typedef {Object} FlowNode - A node in a flow.
 * @property {string} id - The unique identifier for the node.
 * @property {string} type - The type of node.
 */

/**
 * @typedef {Object} Flows - A collection of flows.
 * @property {Array<FlowNode>} nodes - The nodes in the flow.
 */

const FlowRenderer = function () {
    const _this = this || {}
    // #region Constants
    const styleId = 'flow-renderer-css'
    const PORT_WIDTH = 10

    const lineCurveScale = 0.75
    const node_height = 30
    const node_width = 100
    const gridSize = 20
    const workspaceSize = { width: 8000, height: 8000 }
    const snapGrid = true
    const portSpacing = 13.5

    const RED = {}
    RED.view = {}
    RED.view.tools = {}
    RED.utils = {}
    RED.view.gridSize = function () { return gridSize }
    RED.view.tools.calculateGridSnapOffsets = calculateGridSnapOffsets // defined in node-red region below
    RED.utils.parseContextKey = parseContextKey // defined in node-red region below

    /** @type {FlowRendererOptions} */
    const defaults = {
        arrows: false,
        gridLines: true,
        zoom: true,
        images: true,
        linkLines: false,
        labels: true,
        autoZoom: true,
        autoScroll: true,
        flowId: undefined,
        container: undefined,
        document: undefined
    }

    const portDimensions = {
        width: PORT_WIDTH,
        height: PORT_WIDTH
    }

    const portRadius = {
        rx: 3,
        ry: 3
    }

    const widthHeightByType = {
        junction: { width: 10, height: 10 },
        'link in': { width: 30, height: 30 },
        'link out': { width: 30, height: 30 },
        subflow: { width: 40, height: 40 },
        _default: { width: 100, height: 30 },
        _default_no_label: { width: 30, height: 30 }
    }

    const imgByType = {
        batch: 'batch.svg',
        catch: 'alert.svg',
        change: 'swap.svg',
        complete: 'alert.svg',
        rbe: 'rbe.png',
        comment: 'comment.svg',
        csv: 'parser-csv.svg',
        debug: 'debug.svg',
        delay: 'timer.svg',
        exec: 'cog.svg',
        feedparse: 'parser-xml.svg',
        file: 'file-out.svg',
        'file in': 'file-in.svg',
        function: 'function.svg',
        'http response': 'white-globe.svg',
        'http in': 'white-globe.svg',
        'http request': 'white-globe.svg',
        inject: 'inject.svg',
        join: 'join.svg',
        json: 'parser-json.svg',
        'link in': 'link-out.svg',
        'link out': 'link-out.svg',
        'link outlink': 'link-out.svg',
        'link outreturn': 'link-return.svg',
        'link call': 'link-call.svg',
        xml: 'parser-xml.svg',
        yaml: 'parser-yaml.svg',

        'mqtt in': 'bridge.svg',
        'mqtt out': 'bridge.svg',
        'tcp in': 'bridge.svg',
        'tcp out': 'bridge.svg',
        'tcp request': 'bridge.svg',
        'udp in': 'bridge.svg',
        'udp out': 'bridge.svg',
        markdown: 'parser-markdown.png',

        postgresql: 'db.svg',
        range: 'range.svg',
        sort: 'sort.svg',
        split: 'split.svg',
        subflow: 'subflow.svg',
        switch: 'switch.svg',
        template: 'template.svg',
        trigger: 'trigger.svg',

        // dashboard 1.0
        ui_button: 'ui_button.png',
        ui_template: 'ui_template.png',
        ui_toast: 'ui_toast.png',
        ui_audio: 'feed.svg',
        ui_chart: 'ui_chart.png',
        ui_colour_picker: 'ui_colour_picker.png',
        ui_date_picker: 'ui_date_picker.png',
        ui_dropdown: 'ui_dropdown.png',
        ui_form: 'ui_form.png',
        ui_gauge: 'ui_gauge.png',
        ui_numeric: 'ui_numeric.png',
        ui_slider: 'ui_slider.png',
        ui_switch: 'ui_switch.png',
        ui_text: 'ui_text.png',
        ui_text_input: 'ui_text.png',

        // dashboard 2.0
        'ui-button': 'ui_button.png',
        'ui-button-group': 'ui_button.png',
        'ui-chart': 'ui_chart.png',
        // "ui-control": "ui_control.png",
        'ui-dropdown': 'ui_dropdown.png',
        // "ui-event": "ui_event.png",
        'ui-form': 'ui_form.png',
        'ui-gauge': 'ui_gauge.png',
        'ui-markdown': 'ui_text.png', // temporary
        // "ui-notification": "",
        // "ui-radio-group": "",
        'ui-slider': 'ui_slider.png',
        'ui-switch': 'ui_switch.png',
        // "ui-table": "",
        'ui-template': 'ui_template.png',
        'ui-text': 'ui_text.png',
        'ui-text-input': 'ui_text.png',

        'websocket in': 'white-globe.svg',
        'websocket out': 'white-globe.svg',

        /* common contrib nodes */
        Thought: 'alert.svg',
        Idea: 'light.svg',
        cronplus: 'timer.svg',
        'i2c scan': 'serial.svg',
        'i2c in': 'serial.svg',
        'i2c out': 'serial.svg',

        'jimp-image': 'image.png',
        'image viewer': 'watch.svg',
        'annotate-image': 'image.png',

        'MC Read': 'plc-read.png',
        'MC Write': 'plc-write.png',
        'FINS Read': 'plc-read.png',
        'FINS Write': 'plc-write.png',
        'FINS Read Multiple': 'plc-read.png',
        'FINS Fill': 'plc-write.png',
        'FINS Transfer': 'plc-write.png',
        'FINS Control': 'plc-read.png',

        's7comm read': 'arrow-in.svg',
        's7comm write': 'arrow-in.svg',

        // S7 Suite: @flowfuse-certified-nodes/s7 and node-red-contrib-s7-suite
        's7-read': 's7-suite.svg',
        's7-write': 's7-suite.svg',
        's7-trigger': 's7-suite.svg',
        's7-browse': 's7-suite.svg',
        's7-control': 's7-suite.svg',

        // CIP Suite: @flowfuse-certified-nodes/cip-suite
        'cip-read': 'cip.svg',
        'cip-write': 'cip.svg',
        'cip-browse': 'cip.svg',
        'cip-raw': 'cip.svg',
        'cip-subscribe': 'cip.svg',
        'cip-discover': 'cip.svg',
        'cip-controller': 'cip.svg',
        'cip-pccc-read': 'cip.svg',
        'cip-pccc-write': 'cip.svg',
        'cip-sync': 'cip.svg',
        'cip-energy': 'cip.svg',

        // OPC UA: @flowfuse-certified-nodes/opcua (its icon files aren't shipped, so the editor shows the default)
        'OpcUa-Client2-Browse': 'arrow-in.svg',
        'OpcUa-Client2-Call': 'arrow-in.svg',
        'OpcUa-Client2-Explore': 'arrow-in.svg',
        'OpcUa-Client2-ExtensionObject': 'arrow-in.svg',
        'OpcUa-Client2-FileOperation': 'arrow-in.svg',
        'OpcUa-Client2-HistoryRead': 'arrow-in.svg',
        'OpcUa-Client2-Monitor': 'arrow-in.svg',
        'OpcUa-Client2-MonitorEvent': 'arrow-in.svg',
        'OpcUa-Client2-Read': 'arrow-in.svg',
        'OpcUa-Client2-Write': 'arrow-in.svg',

        // Modbus: @flowfuse-certified-nodes/modbus and node-red-contrib-modbus
        'modbus-read': 'modbus.png',
        'modbus-getter': 'modbus.png',
        'modbus-flex-getter': 'modbus.png',
        'modbus-write': 'modbus.png',
        'modbus-flex-write': 'modbus.png',
        'modbus-server': 'modbus.png',
        'modbus-flex-server': 'modbus.png',
        'modbus-response': 'modbus.png',
        'modbus-response-filter': 'modbus.png',
        'modbus-queue-info': 'modbus.png',
        'modbus-flex-connector': 'modbus.png',
        'modbus-flex-sequencer': 'modbus.png',
        'modbus-flex-fc': 'modbus.png',

        // Redis: @flowfuse-certified-nodes/redis and node-red-contrib-redis
        'redis-in': 'redis.svg',
        'redis-out': 'redis.svg',
        'redis-command': 'redis.svg',
        'redis-lua-script': 'redis.svg',
        'redis-instance': 'redis.svg',

        // RTSP: @flowfuse-certified-nodes/rtsp
        'ff-rtsp': 'fa-video-camera.svg',

        // Kafka: @flowfuse-certified-nodes/ffcn-kafka
        'Kafka Admin': 'fa-cogs.svg',
        'Kafka Commit': 'fa-thumbs-up.svg',
        'Kafka Consumer': 'fa-inbox.svg',
        'Kafka Consumer Group': 'fa-shopping-basket.svg',
        'Kafka Offset': 'fa-info.svg',
        'Kafka Producer': 'fa-paper-plane.svg',
        'Kafka Rollback': 'fa-thumbs-down.svg',

        // FlowFuse specific
        'project link out': 'ff-logo.svg',
        'project link in': 'ff-logo.svg',
        'project link call': 'ff-logo.svg',
        'ff-mqtt-in': 'ff-logo.svg',
        'ff-mqtt-out': 'ff-logo.svg',
        'tables-query': 'ff-logo-red.svg',
        'schema-validator': 'schema-validator.svg',
        'questdb-write': 'fa-database.svg',
        'questdb-query': 'fa-search.svg',
        'questdb-mapper': 'fa-exchange.svg',

        'mcp-tool': 'function.svg',
        'mcp-resource': 'file.svg',
        'mcp-prompt': 'template.svg',
        'mcp-response': 'arrow-in.svg',
        'advanced-ai': 'advanced-ai-node.svg',
        'image-classification': 'classification-node.svg',
        'image-depth': 'depth-estimation-node.svg',
        'object-detection': 'object-detection-node.svg',

        // Victronenergy specific
        'victron-virtual-switch': 'victronenergy.svg',
        'victron-virtual': 'victronenergy.svg',
        'victron-inject': 'victronenergy.svg',
        'vrm-api': 'victronenergy.svg',

        'victron-input-accharger': 'victronenergy.svg',
        'victron-input-acload': 'victronenergy.svg',
        'victron-input-acsystem': 'victronenergy.svg',
        'victron-input-alternator': 'victronenergy.svg',
        'victron-input-battery': 'victronenergy.svg',
        'victron-input-dcdc': 'victronenergy.svg',
        'victron-input-dcload': 'victronenergy.svg',
        'victron-input-dcsource': 'victronenergy.svg',
        'victron-input-dcsystem': 'victronenergy.svg',
        'victron-input-dess': 'victronenergy.svg',
        'victron-input-digitalinput': 'victronenergy.svg',
        'victron-input-ess': 'victronenergy.svg',
        'victron-input-evcharger': 'victronenergy.svg',
        'victron-input-fuelcell': 'victronenergy.svg',
        'victron-input-generator': 'victronenergy.svg',
        'victron-input-gps': 'victronenergy.svg',
        'victron-input-gridmeter': 'victronenergy.svg',
        'victron-input-inverter': 'victronenergy.svg',
        'victron-input-meteo': 'victronenergy.svg',
        'victron-input-motordrive': 'victronenergy.svg',
        'victron-input-multi': 'victronenergy.svg',
        'victron-input-pulsemeter': 'victronenergy.svg',
        'victron-input-pump': 'victronenergy.svg',
        'victron-input-pvinverter': 'victronenergy.svg',
        'victron-input-relay': 'victronenergy.svg',
        'victron-input-settings': 'victronenergy.svg',
        'victron-input-solarcharger': 'victronenergy.svg',
        'victron-input-switch': 'victronenergy.svg',
        'victron-input-system': 'victronenergy.svg',
        'victron-input-tank': 'victronenergy.svg',
        'victron-input-temperature': 'victronenergy.svg',
        'victron-input-vebus': 'victronenergy.svg',

        'victron-output-accharger': 'victronenergy.svg',
        'victron-output-acsystem': 'victronenergy.svg',
        'victron-output-battery': 'victronenergy.svg',
        'victron-output-charger': 'victronenergy.svg',
        'victron-output-dcdc': 'victronenergy.svg',
        'victron-output-dess': 'victronenergy.svg',
        'victron-output-ess': 'victronenergy.svg',
        'victron-output-evcharger': 'victronenergy.svg',
        'victron-output-generator': 'victronenergy.svg',
        'victron-output-inverter': 'victronenergy.svg',
        'victron-output-multi': 'victronenergy.svg',
        'victron-output-pump': 'victronenergy.svg',
        'victron-output-pvinverter': 'victronenergy.svg',
        'victron-output-relay': 'victronenergy.svg',
        'victron-output-settings': 'victronenergy.svg',
        'victron-output-solarcharger': 'victronenergy.svg',
        'victron-output-switch': 'victronenergy.svg',
        'victron-output-vebus': 'victronenergy.svg',

        'victron-input-custom': 'victronenergy.svg',
        'victron-output-custom': 'victronenergy.svg'
    }

    const imageNameToContent = {
        'alert.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMjE2Ljc0IC00MTUuMDQpIHNjYWxlKC42MjE0MykiIGZpbGw9IiNmZmYiPjxwYXRoIGQ9Ik0zNzEuMyA2ODMuOTdsMS42MS0xLjYxSDM4OWwxLjYxIDEuNjEtMy4yMTkgNDAuMjMtMy4yMTggMy4yMThoLTYuNDM3bC0zLjIxOS0zLjIxOHoiLz48cmVjdCB4PSIzNzIuOTEiIHk9IjczNS40NyIgd2lkdGg9IjE2LjA5MiIgaGVpZ2h0PSIxNi4wOTIiIHJ5PSIzLjAxNyIgY29sb3I9IiMwMDAiLz48L2c+PC9zdmc+Cg==',
        'arduino.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAYAAAAsEj5rAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAG7AAABuwBHnU4NQAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAAHYSURBVEiJ7ZTBq4xRGMZ/77kzC6XuWN26V8qNdAsbyoI/AvU5u7tB3SihZMGClIVSlhSShb4zN5uxoGYplMWNbCjlkjuUmjKjKXdm3sfCN2NY6i6keVbnvOf0e9/zPuccy/OctVRYU9oYOAb+r8DSkBzCRJZlR4EzwCzSquChmZ1NKb0BiDEacA2YByrAV+BWs9m8WK/XWwDkeY6k0O/3b+qXGpJ6kuTuS5ImJVm/3z8/2ODuDZe+F+NXkibzPB8e+VAI4TDwGdifUpput9tTwFUz2wEsuvuJEMIl4BEwV61Wpw3mJD0xs+3AjdEKL0j6Jmmm+H0MsGLt1EjlL4rYlKT3q9LuYv5ckkYrBOimlFayLDsuySV5jHErcAfoShJwJcZYAR4Dm8pwEsDdnw69GAFOxBg3hBDuApuBWWDZ3SNQMjMDFoBWt9vNJDV6vd7twtBdfwI/AOv1sw9bUkrLwCdgPoSwACwBi8A+4HS5XG6a2cFSqfQuxnhZ0h7g2W8uS3owMFDSS0mdQd8kzRQ34XoR60p67e5fCpffdjqdjcMeppQcOODu54AWsBNYV2Q9klJaSSl5COGYu98DHNhmZhVJ981sb61W+8jAybXUv/+Wx8Ax8C/0A+UBSZXw25H1AAAAAElFTkSuQmCC',
        'arrow-in.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTggNXYxMkg3djI2aDExdjEybDE0LTI1eiIgZmlsbD0iI2ZmZiIvPjwvc3ZnPgo=',
        'batch.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSIjZmZmIiBzdHJva2Utd2lkdGg9Ii42MTIiPjxwYXRoIGQ9Ik0zNC4wMDEgMjcuOTg3bC00IC4wMDR2My45OTdsNC0uMDFNNDAuMDAxIDI3Ljk4N2wtNCAuMDA0djMuOTk3bDQtLjAxTTI2LjAwMSAyOS45ODdsLTctNy45ODZ2MTUuOTg2TTM0LjAwMSAxMy45ODdsLTQgLjAwNHYzLjk5N2w0LS4wMU00MC4wMDEgMTMuOTg3bC00IC4wMDR2My45OTdsNC0uMDFNMzQuMDAxIDQxLjk4OGwtNCAuMDAzdjMuOTk3bDQtLjAxTTQwLjAwMSA0MS45ODhsLTQgLjAwM3YzLjk5N2w0LS4wMU04LjAwMSAyNy45ODdsLTQgLjAwNHYzLjk5N2w0LS4wMU0xNC4wMDEgMjcuOTg3bC00IC4wMDR2My45OTdsNC0uMDFNOC4wMDEgMTkuOTg3bC00IC4wMDR2My45OTdsNC0uMDFNMTQuMDAxIDE5Ljk4N2wtNCAuMDA0djMuOTk3bDQtLjAxTTguMDAxIDM1Ljk4N2wtNCAuMDA0djMuOTk3bDQtLjAxTTE0LjAwMSAzNS45ODdsLTQgLjAwNHYzLjk5N2w0LS4wMSIvPjwvZz48L3N2Zz4K',
        'bluetooth.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAuCAQAAADjedMPAAAAAXNSR0IArs4c6QAAAAJiS0dEAACqjSMyAAAACXBIWXMAAAsTAAALEwEAmpwYAAAAB3RJTUUH3gYEFSkDI2AawgAACLlJREFUSMeNVm1wFeUZPe/H7t7szZIbAkRirsqtCtGEBEQjesGULymKBiLCVYRq60csHWvb0Tqj/Zg60zpjp2WKf0oLgiiCtFhERSUSmPIRQhC4EQU0FZIKwcSb5JLN3bv7vk9/LNQ6g9Pun3d3Z8+zZ87zPGcOuySCi1weinjCO8grWVzC7HQ/VxnDutiH4Bd9C43r3HJrW/VTkzb4Rh4oE8VqCN7/W8BDoSoqaQ2+iM9+a091jwDixUnDBy5S4hsYjNLHs11q1CAvqt79i6tM1ZnZ7F1nDCpTef+7gAehIFpV0vIZYJnj9z5VW6Wm2Ifcb7EyVmkEX+Mhv4JZ509AiRv9QvscjABgsMzpbw6bPuNwtWDWEZ/lytGFQRECrZCBB8UNcB+QQdxw/V/6+2Pl6kCOBAAwIDbp/c2Tanzy5vBKFmMTItXa5DUG0K+Eywq4oyN+rd/F63Wxsq0Jkf2209cLi9VfWr6UwEDgkcsWWjs/6P3YP6FW6Ga6Uo8PpFEouOKPBlk12e41ovYtzn7rqGmpDYNlQ0M28CUxA8QAcBCkM2XHM2Pr1EJnAQM+4a8YEPtyM31+yHgo0p2t0h3B1mxBUIJtfp1+SxsukPQzEowAqCwARMxJ78+ftCFbLuIyzat0d/ahyCGDL1Cr3FCQGVa1fDr4rT7Iq3S51Qtt2woaAA48MHQMIAin7r13J4yxusR4A5BY5S5Q/DnU2L59WCXkDv9us+D518SU4SNlazDCas2fszVnRMBAutZPA4B0anb/qGq/S95h5ds19nNAo4gZSbPCTJobSt0PSZ9+rQExYxlrQCrWMp2IiKjl2yl7eZmXDp/8ge21jqgwk2bMaBRImklzGYsZFWb/Pk1EmjJrUqZlNoqkeb6AbplVYSbN5WX5I5o0Ka0yeyfFjGUsaSZNvoc+kyv5/GE19tFHqR9gFFuyYvUN1joATAMaYD77nLcRurPtDABjymR6/rCV/DO5h+Q8f5RuFifyh9zY4cFbp21DjGH4PRvNJ5cCFI4RDDWNR3hq5fAUwIj6d83+y8ddIiHqvLMKc5wGLLFLjZR9hT3afvcmlSEirenklgJj3wwiIk1vzG1A75rwXmc23dqAokipscRuwByHt+Wi9qA7zegMJuBKsfHoXxfofjDgsrldL+ZNQIOhUL3wavESAoH635j/hx1Ru9afZgy6Ubsth208ZSbNCnNWiSmSZirmiH013mD4t3ynJtKaQvFIBwN7J05xro40IOxCytzG+THWibg8yX/dZyEuxw78DPPT22dTP4FBlDOAAaKKAaD+trr6NHnjI1PFZc5JHpedOMZElPJ2k/qNv84abqWpB5/w4QW7zlRuLVtEkdAsGBgI1N90288//Z27i4/JbRIVg9+jF/hl5tmcgBmRNe7fCj70Rhk351iQxuTIzqGjZ8a+F7+bWWAAAAqGdsx+7EAkfyw4JbJ8CFXWWjl1KGudBC8BeVNFeVBjr3VPO91mQmzI3mG04okj+2cSAxQIxD5INrTUyCrVbXYpZo2wdvrlwVRBXkloKG0WUOk+7oi+ExSX86zNXtSIy6t+CAACDIzKnpkcKxlqFsDt1u5cuTipQxQg6qwZ/m4k5EY1TB3iyZFv9x/n49nVBStWjrwXIDACI1ZUcfulm7Ye5Muoq6god1DdbhTzjmCBypmIGctF0kyaZSJppmxHJM0GNIqzL58fm/AgIk09r5YaMcMRS+xwAZPmchEzxCTZGwyKhBxnN+Wulcf5meC49ebq4fey84NMCE0FKLhm6TWntrTTteIYSiMJltG9QVQiZjSKJXbMiBn1MUdMcRrFl+vC8VHn9j0bbmPTs9SjiUhR78vLxTSRcpJmzAiZ8EqWFh3BaDZRN2Wjxhj1q7WxexnA0Hegju8KByHa3HQb+gCO4nsWv+TbN7rdNJp1BGlRyXiXXKCA62VezBpxpf79n0beAxB0f+vMnxzRmkAEAL/8oHWazmowFKc2r3zd/gLXS2CB6pJI2TFjbukssVw4IrOWSBNpNbC9tsKc47w9N5SxZVaBMc/eN1H3EREp6l/TKGaJuaUxI2Xzd8TCSGHWFR/jn6uL7gMAPbB/2vfTJWjLFQ8BDCCoekMX3N/eslJDg8NZvOR+VxRmF0beEfLv7i38JjZSNqPlyGwAgds8Z/WRGrvJA3ImgwZnjHUGI9TqRbU/DU2mb8Pzb42UncEef6fmc3lUVykHNcVPLt/+Y9Z78JaPWjpR3m/z6Y41BHBonHFO0OMLb1gTtrN7083fxecOqlRUz+UypYG0KHWz+bx88c+n3nisa6IAOgoLVI/LDYAAGjmw8aGpKwCA0LM+9fAYK6PgdpiLFTQfJ1YBiNo76awahYdPLvWrFHC5OxkJCaUB4uyKR6auIGgAfS+tv++Md7l7J6I2sArjhOh0zuVnUqFlGuOsT3Nx9hH/B13Cz/KE969IXXn5fYyBoteGUSKz9sGlrYXD5GndG5RGRuQ/xCeFfGqWG+vQlY2rHhcASlAtAGANH/A8QaGPgwHoXzuzcZQg7/KhNuo227w+S/C6vHyRR1BsKbPDBYCEBDqCMHLEbRMMFzZyYO3kB0+TK+L6FEliNnld4jvBFs2LhKl69Z5cCOoILsBfo043H8JBLPPS9MbT9AQbYe2lvFiMQ+6QbHHf4+fAASYksqqdgPawT0hIYJEwFYFAADLrG35wgzeavW2lc/Osp4P1vFac9KOGhBVmJAsQpIBKlpAXGEyI7M1ZAQPQ+3L9A3GZFnG9112MNXpgGAbbOM5nqv+kNCbaKSE7gnYKVTiaqzc8CWReqX+AWTd6jgyoWtxJsyJNOSksWF+PeRYAJTqCkAUA3GVs9Sz64pWxjyTkXe7rdrPfiiq1SPS4UPK/Yh77Kit7IFXJLqgQ9Y7GHpUbu0eJdnuMGnS7TWaRl5Bb/Ij4xqCpREICVapKDZhpobJ/zETtZpHOAd0mQN4w6x3/DuPrsfTf18syu360MqUAAAAASUVORK5CYII=',
        'bridge-dash.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTkuOTI0IDYuNjFjNC4zNzIgNS40MzMgNy4xODIgMTMuODkzIDcuMTgyIDIzLjM5NyAwIDkuNDkzLTIuODA0IDE3Ljk0Ni03LjE2NyAyMy4zNzltLTQuMjk0LTM4LjM5YzUuNjQ1IDkuNDE3IDcuMTcyIDIwLjk0NC4wMjQgMjkuOTkzbS00LjM2LTIxLjY2MWMxLjMzOCAxLjQ1OSAyLjIxNSAzLjkwNiAyLjIxNSA2LjY4IDAgMi41NzEtLjc1NSA0Ljg2My0xLjkzMSA2LjM0NiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2UtZGFzaGFycmF5PSIxNC4wOTYsIDMuNTI0IiBzdHJva2Utd2lkdGg9IjMuNTI0Ii8+PC9zdmc+Cg==',
        'bridge.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTkuOTI0IDYuNjFjNC4zNzIgNS40MzMgNy4xODIgMTMuODkzIDcuMTgyIDIzLjM5NyAwIDkuNDkzLTIuODA0IDE3Ljk0Ni03LjE2NyAyMy4zNzltLTQuMjk0LTM4LjM5YzUuNjQ1IDkuNDE3IDcuMTcyIDIwLjk0NC4wMjQgMjkuOTkzbS00LjM2LTIxLjY2MWMxLjMzOCAxLjQ1OSAyLjIxNSAzLjkwNiAyLjIxNSA2LjY4IDAgMi41NzEtLjc1NSA0Ljg2My0xLjkzMSA2LjM0NiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjMuMjI0Ii8+PC9zdmc+',
        'cog.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjAgMTJhMTggMTggMCAwIDAtMy40OTQuMzZsLTEuNDI4IDUuNzE1LTUuMDYtMy4wMzZhMTggMTggMCAwIDAtNC45NDYgNC45MTdsMy4wNDUgNS4wNzgtNS43NjUgMS40NDJBMTggMTggMCAwIDAgMiAzMGExOCAxOCAwIDAgMCAuMzQ1IDMuNDM0bDUuNzc1IDEuNDQ0LTMuMDcyIDUuMTJhMTggMTggMCAwIDAgNC44OTMgNC45MjRsNS4xMzctMy4wODMgMS40NTUgNS44MkExOCAxOCAwIDAgMCAyMCA0OGExOCAxOCAwIDAgMCAzLjQ3LS4zNTNsMS40NTItNS44MDcgNS4xMjggMy4wNzZhMTggMTggMCAwIDAgNC45MDUtNC45MTNsLTMuMDc0LTUuMTI0IDUuNzgzLTEuNDQ2QTE4IDE4IDAgMCAwIDM4IDMwYTE4IDE4IDAgMCAwLS4zNjctMy41MjlsLTUuNzUtMS40MzcgMy4wNDEtNS4wNjlhMTggMTggMCAwIDAtNC45MzctNC45MjhsLTUuMDY1IDMuMDM4LTEuNDMzLTUuNzI4QTE4IDE4IDAgMCAwIDIwIDEyem0wIDlhOSA5IDAgMCAxIDkgOSA5IDkgMCAwIDEtOSA5IDkgOSAwIDAgMS05LTkgOSA5IDAgMCAxIDktOXoiIGNvbG9yPSIjMDAwIiBmaWxsPSIjZmZmIiBvcGFjaXR5PSIuOTgiIHN0eWxlPSJpc29sYXRpb246YXV0bzttaXgtYmxlbmQtbW9kZTpub3JtYWwiLz48L3N2Zz4K',
        'comment.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMzYuMTkgMjguNmMwIDYuMDg4LTcuMjg5IDExLjAyNC0xNi4yOCAxMS4wMjRhMjMuOTggMjMuOTggMCAwIDEtMi45ODItLjE4NWMtMS4yNzItLjE1OS03LjkzMyA3LjUyNi0xMy4xMTMgNi41My4xOC0yLjAwNCA4LjE4LTYuMDA0IDUuODctOC43OUM1Ljk5MyAzNS4xNiAzLjYzIDMyLjA2NiAzLjYzIDI4LjZjMC02LjA4OCA3LjI4OS0xMS4wMjQgMTYuMjgtMTEuMDI0IDguOTkxIDAgMTYuMjggNC45MzYgMTYuMjggMTEuMDI0eiIgZmlsbD0iI2ZmZiIgc3Ryb2tlPSIjYmFiYWJhIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS13aWR0aD0iMS41IiBzdHlsZT0iaXNvbGF0aW9uOmF1dG87bWl4LWJsZW5kLW1vZGU6bm9ybWFsIi8+PC9zdmc+Cg==',
        'db.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMzU1IC03MDQuMzYpIj48ZWxsaXBzZSB0cmFuc2Zvcm09Im1hdHJpeCgxLjI4NjggMCAwIDEuOTI2MyAtNjQuNDQ0IC02MDcuNTYpIiBjeD0iMzQxLjI1IiBjeT0iNjg4LjYxIiByeD0iOS44NCIgcnk9IjMuMjUiIGNvbG9yPSIjMDAwIiBmaWxsPSIjZmZmIi8+PHBhdGggZD0iTTM4Ny4zMiA3NTAuNDhjMCAxLjk0OS01LjY2OSA1Ljg3OS0xMi42NjIgNS44NzlzLTEyLjY2Mi0zLjkzLTEyLjY2Mi01Ljg3OXYtMjcuMDQzYzAgMS45NDkgNS42NjkgNi4yNDIgMTIuNjYyIDYuMjQyczEyLjY2Mi00LjI5MyAxMi42NjItNi4yNDJ2MjcuMDQzIiBjb2xvcj0iIzAwMCIgZmlsbD0iI2ZmZiIvPjwvZz48L3N2Zz4K',
        'debug.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTAuMDA0IDE0LjQ5OWgyME0xMC4wMDQgNDYuNTAzaDIwTTEwLjAwNCAyMi41aDIwTTEwLjAwNCAzMC41MDFoMjBNMTAuMDA0IDM4LjUwMmgyMCIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIuOTk5NzAwMDAwMDAwMDAwMyIvPjwvc3ZnPgo=',
        'envelope.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSIjZmZmIj48cGF0aCBkPSJNMjAgMzIuOTZsLTE4LTE4aDM2eiIvPjxwYXRoIGQ9Ik0yIDIwLjM2bDE4IDE4IDE4LTE4djI2LjFIMnoiLz48L2c+PC9zdmc+Cg==',
        'feed.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSIjYjg1YzVjIiBzdHJva2U9IiMwMDAiPjxwYXRoIGNvbG9yPSIjMDAwIiBkPSJNLS4wMS0uMDA0aDM5Ljk5OHY2MEgtLjAxeiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJub25lIi8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTQ1MC4yNjYgLTU4NS4zNykiPjxyZWN0IHg9IjQ2NC4yNyIgeT0iNjI1LjM3IiB3aWR0aD0iMTIiIGhlaWdodD0iMTIiIHJ5PSIyLjQiIGNvbG9yPSIjMDAwIiBmaWxsPSIjZmZmIiBzdHJva2U9Im5vbmUiLz48ZyBmaWxsPSJub25lIiBzdHJva2U9IiNmZmYiIHN0cm9rZS13aWR0aD0iNCI+PHBhdGggZD0iTTQ2MS4yNyA2MTguODdsNS41LTIuNWg3bDUuNSAyLjVNNDU5LjI3IDYwOC44N2w1LjUtMi41aDExbDUuNSAyLjVNNDU3LjI3IDU5OC44N2w1LjUtMi41aDE1bDUuNSAyLjUiLz48L2c+PC9nPjwvZz48L3N2Zz4=',
        'file-in.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBjb2xvcj0iIzAwMCIgZmlsbD0ibm9uZSIgZD0iTTAtLjA0aDQwdjYwSDB6Ii8+PGcgZmlsbD0iI2ZmZiI+PHBhdGggZD0iTTUgOS45NmgxNHYxNmg5djdIMTh2MTBoMTB2N0g1eiIvPjxwYXRoIGQ9Ik0yMiA5Ljk2bDEzIDEzSDIyeiIvPjxwYXRoIGQ9Ik0yOCAyNS45Nmg3djZsNSA2LTQuOTg3IDYtLjAxMyA2aC03bDEwLTEyeiIgZmlsbC1ydWxlPSJldmVub2RkIi8+PC9nPjwvc3ZnPg==',
        'file-out.svg': 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI2MCIgdmlld0JveD0iMCwgMCwgNDAsIDYwIj48cGF0aCBjb2xvcj0iIzAwMCIgZmlsbD0ibm9uZSIgZD0iTTAtLjA0aDQwdjYwSDB6Ii8+PGcgZmlsbD0iI2ZmZiI+PHBhdGggZD0iTTUgOS45NmgxNHYxNmgxNnYyNEg1di03aDV2N2wxMC0xMi0xMC0xMnY3SDV6Ii8+PHBhdGggZD0iTTIyIDkuOTZsMTMgMTNIMjJ6Ii8+PC9nPjxwYXRoIGQ9Ik01IDMwLjk2SDB2MTRoNXYtMkgydi0xMGgzeiIgZmlsbD0iI2ZmZiIgZmlsbC1ydWxlPSJldmVub2RkIi8+PHNjcmlwdCB4bWxucz0iIi8+PC9zdmc+',
        'file.svg': 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI2MCIgdmlld0JveD0iMCwgMCwgNDAsIDYwIj48ZyBmaWxsPSIjZmZmIj48cGF0aCBkPSJNNSAxMGgxNHYxNmgxNnYyNEg1eiIvPjxwYXRoIGQ9Ik0yMiAxMGwxMyAxM0gyMnoiLz48L2c+PHNjcmlwdCB4bWxucz0iIi8+PC9zdmc+',
        'function.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMzAuOTk5IDMxLjAwNXYtM2gtNi43NjJzLjgxMi0xMi4zOTcgMS4xNjItMTQgLjU5Ny0zLjM1IDIuNjI4LTMuMTAzIDEuOTcxIDMuMTAzIDEuOTcxIDMuMTAzbDQuODYyLS4wMTZzLS43ODMtMy45ODQtMi43ODMtNS45ODQtNy45NDYtMS43LTkuNjMzLjAzYy0xLjY4NyAxLjczLTIuMzAyIDUuMDY1LTIuNTk3IDYuNDIyLS41ODggNC41LS44NTQgOS4wMjctMS4yNDggMTMuNTQ3aC04LjZ2M0gxOC4xcy0uODEyIDEyLjM5OC0xLjE2MiAxNC0uNTk3IDMuMzUtMi42MjggMy4xMDMtMS45NzItMy4xMDItMS45NzItMy4xMDJsLTQuODYyLjAxNXMuNzgzIDMuOTg1IDIuNzgzIDUuOTg1YzIgMiA3Ljk0NiAxLjY5OSA5LjYzNC0uMDMxIDEuNjg3LTEuNzMgMi4zMDItNS4wNjUgMi41OTctNi40MjIuNTg3LTQuNS44NTQtOS4wMjcgMS4yNDgtMTMuNTQ3eiIgZmlsbD0iI2ZmZiIvPjwvc3ZnPgo=',
        'hash.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSIjZmZmIiBzdHJva2Utd2lkdGg9Ii44NTciPjxwYXRoIGQ9Ik0xNy45OTcgOC45OThsLTUuOTcyLjA3Mi00LjAyOCA0My45MjggNS45MTQuMDcyeiIvPjxwYXRoIGQ9Ik02IDE2Ljk5OWwtMSA2IDMxIDEgMS02eiIvPjxwYXRoIGQ9Ik0zMS45OTYgOC45OThsLTUuOTcxLjA3Mi00LjAyOSA0My45MjggNS45MTQuMDcyeiIvPjxwYXRoIGQ9Ik0zLjk5OCAzNy4wMDRsLTEgNiAzMSAxIDEtNnoiLz48L2c+PC9zdmc+Cg==',
        'image.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACMAAAAjCAYAAAAe2bNZAAACQ0lEQVR4AeyWyys9YRjHz5zfxSXksrKR3JYkKZGF2ChKysIfIEsLLFwWNqws7FiwoZTCRlZSyjVlZ0GKlGxdshKOz8OcSe953zNzZGbOgr4f7zzPe3m+533nzJxoJI3+0s9MLBZbg7A1EsXBH06qG0Qt/AuaeO1xOSYLAx+yLGsnaCi8AaJsMSMXvsHO50MJ/HUr4qsZDExj4A6u4YG4ltYo38xQuJOqgxBXNhfH5LNotfLNDNX6QZUcVbWajMd+mrmNF1HaRyV2wpTNsM2TIJ/QWcRwMaHJn5A7A61SMoOJSlYZhUVIKh4RsjNlDNqDJ5CbuZF8jGutPJvBiMUKqyDqJdbdE9LnQOEraIZcGIZnp1Nz4dkMc9vh6803h6Eacj8mT2Yo+o+KK6DqgL48NekWM8eCUnWcJzNMGoIcUCXPjl0Wlveb2qeN7bHywdrUAa5mmFzIpCkwSY5u1tT5Nc9amcSH0AMJcjXDjAVwUx+FepMNor+I/kuoB62SmmEB+dRd2pmJyWXGy1c/oYd8FckbKAajjGZYQL7K68aZ+g5598h95PSyjtwb5yTkiGjMMpphipxrOW0qymfwNgYqbAaIt8CTtGZYKIPZS/AdNTDpwmaG1rO0Zpg9Bv8hUJnMtAbqwi5mMmN3B9v8mjHtt3ZneNU3gd+aV01pzaiDgorFzGsk8lmO58t+0FD5CEQXUc5CfgZ2SASNIVBHzTfolp2JYGiTQJ66BbRhkIGH0w8zGBBDzyTuQ+JFPDhmJAibtDLzDgAA///iRoiIAAAABklEQVQDAPQ90lai088BAAAAAElFTkSuQmCC',
        'inject.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTggNXYxMkg3djloMTV2LTdsNiAxMS02IDEydi04SDd2OWgxMXYxMmwxNC0yNXoiIGZpbGw9IiNmZmYiLz48L3N2Zz4K',
        'join.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNNDAuMDAxIDM5Ljk5bC0uMDMyLTE5Ljk1NS0xMS45NjcuMDE3djE5Ljk4M2wxMi0uMDQ2TTguMDAxIDI4LjAyN2wtNCAuMDA0djMuOTk3bDQtLjAxTTE0LjAwMSAyOC4wMjdsLTQgLjAwNHYzLjk5N2w0LS4wMU0yNS4wMDEgMzAuMDI3bC03LTcuOTg2djE1Ljk4Nk04LjAwMSAyMC4wMjdsLTQgLjAwNHYzLjk5Nmw0LS4wMU0xNC4wMDEgMjAuMDI3bC00IC4wMDR2My45OTZsNC0uMDFNOC4wMDEgMzYuMDI3bC00IC4wMDR2My45OTdsNC0uMDFNMTQuMDAxIDM2LjAyN2wtNCAuMDA0djMuOTk3bDQtLjAxIiBmaWxsPSIjZmZmIiBzdHJva2Utd2lkdGg9Ii42MTIiLz48L3N2Zz4K',
        'leveldb.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACMAAAAyCAYAAADWU2JnAAAAAXNSR0IArs4c6QAAAAZiS0dEAAAAAAAA+UO7fwAAAAlwSFlzAAALEwAACxMBAJqcGAAABh9JREFUWMPtWFtsXNUVXfuO52XjJ8GxMRBI0oAhgBJCCI9IpSppRVErVKmI9wdCQiAM4qGqjUDqRyWQEI+qIPGQ+KiUFEFLAAFVixCRGqUBSoIDcV6O7Tjx+BHb4xnP3OfZqx9jx46ZO34wjoSa/Xnu3eeus886a+17gDNxJn7AIfNNOLiDF5x3ORoDDyuqz0b9qU8pJOi70t+5k3su/YkcBUTLAmYFGNnZhfVi4ed1zXiyIspk4GM4UiFpEZrAQzsARqLw1SBCFUuEzSZAsiKOczVAM0SQG+FfIXh75Ci+WH611Tuv1R/exab0AF9z80oTcE/Xbn3QGN680PJnhvQ3gc9/kqQzrnuzJ/jTWZNIWnZWHyPJ3Kj+tpx8ICkA4Lt6rzHakxvVd0lNhiY4Od5nAu0DgIFBlcUka+9ePum77C6BXrn/EzbNd2Inx3+pkvk03yH5up3h6t0fal3qgFaWylOjB3Z/pK1hpeTAET6x0NXms/pI4LFflSSVpNIYsnMXX9r/b2480cOLssOs3gSV0RS3GKOvknwotDK+p1s8m0z3c2M+o9GFAnPz+r4qnQKwQqhSCyALYANfX1HVByZzrCKnXaIJoKYR25PV8FQ51L2bvyI11rmLFnVuXIpXWr+0LEnkRvC4GnqFmSGl1KQiVIAmEkWw5IIruY0ELrqaVMLYGR5S5XsjvdjbcpmsfOMB/u3mR9Ha0orVGsDyXNkUT+IqCCMAISKygOOn9D1uZcnQ0LHpXCn+3qk5qvonz9aHZ63M/ERbJqu5EIeRopxxsuJbFmOnwxRP9OC4iESmj1kzj7abQ4oEy/95YnJekqxdij6AVigYANGnNqDNHsNHhaTygHKyuGmsX1oHj/DGvg48AeBtUO4EJB4uWmN60u7dHJebgH/0HOanCKqzsbIoUZ2sriuqwKpvera2FSVwJDpFpniVHAGwGcDm7v+yuaaRl0pEliWrcVfgM1lVLxsATvCP0xYkXjSBvBp8nU7hPRrp1IDfhHM3pPjGKPNjfH6wawrt3EKlr0Mb5vq2neG9To6dpL48vTLF7GArSfquOr7DLaMp3lgO3oyPcO3IMf4+8Dk8seWTOtNWQmcKO1URkziA2+uacLubZ8aKYB+AHc44D8Ur0dH9pfSt2iiHZ2YHnl5LlWjgAZEof2ECWUnl6mQNVlXVF05SmBbNSfRiSdQA2EDymrMaCtL2oxsAkiA500YAEBUT5yQ6QyhLWcO8FLjYRAuxnbD4rmsL5XQocGEREg7GswXZQdm/OAo8/aCAXp7HRRBuB8Yn7TT+TGUai4aH0IDqZPEzAJUlt6nlMjnhHZOlvisfTgIqZ6WcLLa/sxnVtU3WtzPJP9MOzMyxoW7eRmW3qo4GntrTrKFIzzLzmVKVaTV6JPD12e/aAcPtIJaE9cXfed2y9fi68TzJAcA5F8pbAN46uZUB173waziPb5Mfj/VzSeAyPu3vFg3LeFxErPtr+eYbGStbVACzjI904R6RQjs6S6entDP6wWgXz2pF+f6fSE2mU3wsTIGtMANLVMsttcuY3UeoMZpW5dPtH2tssIsRNYyU+qgJNOK7jJIa7dmjt3o2P5tQ3nzNUjz3vXvgiZVMthFKPWXoZFCnmmCdaorD5pvNm0qJ1PSG9xSRL5UjIX8fABA/2o4Ds2zT6QkTSLBiPZaHgBE4GX6+2CBI0BnH6yBb0/1oLwomN8I/kFjb286nFhMIQHuoC+8SsrG+2dpRognSTz1btx/v4CW+q3mWKQpsVo7189bsMH9XuBTQVbNd6sRSB/W+CfXc+vGLer6b021Tijr/ptwEmkqnuO7T17hJVXs9R7vtLBvmfKeXHdaWwMVdlfV4JpaQg0M9fL+2EUP5Meyra5I78mk0VCS4JpZA42Rj7dkYjSZQnxnEC91fyT/6DyO96jquOf9y3G1FcH3gyc7cGNsamq0vF3zbOdCpa+pb0AZirYhcQXA0GsfQQCcOnXMh4ibAgBXBEt8VJ1GF5cZnQyQqLQChBp9A8Bd3HP+prLUOlvXqFQDWgJWf27g48LnSd2GpL1ZtM+qOfcuOqgbJ1zfTEbHaz9xsn4n/q/gfqTGjd49vU6gAAAAASUVORK5CYII=',
        'light.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyB0cmFuc2Zvcm09Im1hdHJpeCguNzg3MzcgMCAwIC43ODc5MyAtMjcxLjI5NCAtNTI5Ljk5KSIgc3Ryb2tlPSIjZmZmIiBmaWxsPSJub25lIj48ZWxsaXBzZSB0cmFuc2Zvcm09Im1hdHJpeCgxLjQ5MjQgMCAwIDEuNDYxNiAtNTkuNDkxIC0zNDMuNDYpIiBjeD0iMjg3Ljc1IiBjeT0iNzE1Ljg2IiByeD0iMTAuNzUiIHJ5PSIxMiIgY29sb3I9IiMwMDAiIHN0cm9rZS13aWR0aD0iNC4wNzEiLz48cGF0aCBkPSJNMzYyLjUgNzE3Ljg2djE1LjVjNi4zNzEgMi4xMjggOC43MTIgMi4wMDMgMTUgMHYtMTUuNSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLXdpZHRoPSI1LjAxIi8+PHBhdGggZD0iTTM2Ni41IDcxNy44NmwxLTEyaDVsMSAxMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2Utd2lkdGg9IjMuMDA2Ii8+PC9nPjwvc3ZnPgo=',
        'link-call.svg': 'data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPCEtLSBDcmVhdGVkIHdpdGggSW5rc2NhcGUgKGh0dHA6Ly93d3cuaW5rc2NhcGUub3JnLykgLS0+Cjxzdmcgd2lkdGg9IjEwLjU4M21tIiBoZWlnaHQ9IjE1Ljg3NW1tIiB2ZXJzaW9uPSIxLjEiIHZpZXdCb3g9IjAgMCAxMC41ODMgMTUuODc1IiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPgogPHBhdGggZD0ibTguMjAyMSAyLjM4MTItNC44OTIyIDAuNTM2MTIgMS42MDQgMC45MjYwNC0xLjAzOTUgMS44MDA0YzAuNzM3MTktMC4zNzQwMiAxLjY0MzctMC4zODIyNyAyLjQwOTUgMC4wNTk4OTIgMC43NjUxMSAwLjQ0MTc0IDEuMjExOCAxLjIzMDEgMS4yNTc3IDIuMDU1bDEuMDM4NC0xLjc5ODYgMS42MDQgMC45MjYwNHptLTIuMzgxMyA0LjEyNDRjLTAuNzcwMTYtMC40NDQ2NS0xLjc0MDItMC4xODQ3NC0yLjE4NDggMC41ODU0Mi0wLjQ0NDY1IDAuNzcwMTYtMC4xODUgMS43NDA2IDAuNTg1MTYgMi4xODUzIDAuNzcwMTYgMC40NDQ2NSAxLjc0MjIgMC4xODUzMyAyLjE4NjktMC41ODQ4MyAwLjQ0NDY1LTAuNzcwMTYgMC4xODI5NS0xLjc0MTItMC41ODcyMS0yLjE4NTh6bS0zLjMxOTMgMS41MTU5LTEuODIxMSAzLjE1NDIgMy42NjYyIDIuMTE2NyAxLjgyLTMuMTUyNGMtMC43MzczMSAwLjM3MjY2LTEuNjQzMSAwLjM3OTYxLTIuNDA4Mi0wLjA2MjEyOS0wLjc2NTg1LTAuNDQyMTYtMS4yMTIyLTEuMjMwOS0xLjI1NjktMi4wNTYzeiIgZmlsbD0iI2ZmZiIvPgo8L3N2Zz4K',
        'link-out.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNNyAzOC45OHYzLjk4M2gxMXYxMmwxMy0yM0gxOWwtLjQ2My4wMTdjLTEuMjggNC4wNDgtNS4wNjYgNi45ODMtOS41MzcgNi45ODN6bTEyLTExLjAxN2gxMmwtMTMtMjN2MTJIN1YyMC45bDIgLjA2NGM0LjQ2NyAwIDguMjUgMi45MyA5LjUzNCA2Ljk3MnpNNi45NSAyNC4yMmE2IDYgMCAxIDEtLjA4MyAxMS40NTYiIGZpbGw9IiNmZmYiIHN0eWxlPSJpc29sYXRpb246YXV0bzttaXgtYmxlbmQtbW9kZTpub3JtYWwiLz48L3N2Zz4K',
        'link-return.svg': 'data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPCEtLSBDcmVhdGVkIHdpdGggSW5rc2NhcGUgKGh0dHA6Ly93d3cuaW5rc2NhcGUub3JnLykgLS0+Cjxzdmcgd2lkdGg9IjEwLjU4M21tIiBoZWlnaHQ9IjE1Ljg3NW1tIiB2ZXJzaW9uPSIxLjEiIHZpZXdCb3g9IjAgMCAxMC41ODMgMTUuODc1IiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPgogPHBhdGggZD0ibTIuNjYyMyAxMy4yOTIgNC44OTIyLTAuNTM2MTItMS42MDQtMC45MjYwNCAxLjAzOTUtMS44MDA0Yy0wLjczNzE5IDAuMzc0MDItMS42NDM3IDAuMzgyMjctMi40MDk1LTAuMDU5ODkyLTAuNzY1MTEtMC40NDE3NC0xLjIxMTgtMS4yMzAxLTEuMjU3Ny0yLjA1NWwtMS4wMzg0IDEuNzk4Ni0xLjYwNC0wLjkyNjA0em0yLjM4MTMtNC4xMjQ0YzAuNzcwMTYgMC40NDQ2NSAxLjc0MDIgMC4xODQ3NCAyLjE4NDgtMC41ODU0MiAwLjQ0NDY1LTAuNzcwMTYgMC4xODUtMS43NDA2LTAuNTg1MTYtMi4xODUzLTAuNzcwMTYtMC40NDQ2NS0xLjc0MjItMC4xODUzMy0yLjE4NjkgMC41ODQ4My0wLjQ0NDY1IDAuNzcwMTYtMC4xODI5NSAxLjc0MTIgMC41ODcyMSAyLjE4NTh6bTMuMzE5My0xLjUxNTkgMS44MjExLTMuMTU0Mi0zLjY2NjItMi4xMTY3LTEuODIgMy4xNTI0YzAuNzM3MzEtMC4zNzI2NiAxLjY0MzEtMC4zNzk2MSAyLjQwODIgMC4wNjIxMjkgMC43NjU4NSAwLjQ0MjE2IDEuMjEyMiAxLjIzMDkgMS4yNTY5IDIuMDU2M3oiIGZpbGw9IiNmZmYiLz4KPC9zdmc+Cg==',
        'mongodb.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAYAAAAsEj5rAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAG7AAABuwBHnU4NQAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAAEbSURBVEiJ7davSwRBGMbx76rJ4Gky62EThNOmWfwL7mlm0WAw2U2mK3aDwj5gMBgEi8FmEbGIWYMGwR8gJssGhb2dmdsNIr5t5n3nMy8TZibL85wmY6hR7e+AkmYlTTUCSpoAjoEjSa1aoKRhIAfaQAc4kTRap8NtYPnbeAnYHQiUNAZslaTWJS0O0uEGMF4ynwG9JFBSBmxWbLYgqZPSYRuYrAABVlPA+QAGMJcCTkeAMyngcwT4mQI+RYCPKeAZ8BYAL6JB2y/AQQB0NFjEXkXu0PZlEmj7BjgtSd0Ca/3WhS6HLj/P6gPo2u57vpWg7VdgBbgrpnZsX1etCV6wtt+Bh2J4H6r//Y/USGTdPnAOXIUKs/+fQ+34AkBdPov8hXWQAAAAAElFTkSuQmCC',
        'mouse.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAYAAAAsEj5rAAAAAXNSR0IArs4c6QAAAAZiS0dEAP8A/wD/oL2nkwAAAAlwSFlzAAALEwAACxMBAJqcGAAAAAd0SU1FB98CBBcXKYRGaWIAAAIfSURBVEjHrVY9a1RBFD33bjAhNqYTBW0kpBErawPpjIq4RWyEYG2hiIWdnY3+Aiut/GhiYyeIhb/AJGgQFAtTpFlWCYjnHIvMw3XzXvI2m1vNx50zc7/OHaClSLLtB2WMsUXSkiSRfHgYYAAA29clmeSZJt0cBdh2pwz7h/HKm9qRJ2OD2Z4vpi7vF5SJOn9lZgV0SdKk7bsAEBEXbSeALdtvIuLPoP4uIVmBzktyMdG2RdJlooH1hcFzTaDvCtgLSfNl7bgkD1gxK+lWccPzRjeQXC5gdwaVSJ4eBKxeZPt20e8OO726+ZOkrzUX/Qc4tLci6WN1SRZnV/uzth+3jT5JZOYqgJkskdkVnsxcbwvY6XRgmxExASCaKiVGzNG9S8/2WFQyUbN2VdIvAOuZ2Ss+/l1z8REAc7bnALiR86qELolsSZ9tr5REfkTytaSfA4lu2z8q4ohhQABd25sRcTIiFm1fADATEZOl7PoANgA8i4g1Sd3MXAJwIiK4y+SI6GfmhzJ91YInFw7MhzUpNh7BHijKto+OAhARYVtVPuYwU0TE5REBp2z3M1N1Tn5q+9uIreELydWmzRsl9061LLtzhRPP79nQSXq4hQ7PSR4juW37ZSNr24akqfLK7ySvNdDWFUnbRW+61U9C0lo5sCnpHslFSfclbXmnsbytY5s9fwqSzkra8L/OZJLvq59DK7A635EM29O9Xm/fc38BtSAs2DgLlw8AAAAASUVORK5CYII=',
        'parser-csv.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjYuMDAxIDcuMDM0bC0yMiAuMDQzdjQ1Ljk1OGgzMnYtMzZ6bS0xNC44MzggMTRoMi44Mzh2MTUuMDAxaC0zVjI1LjczOGMtMS4wMjcuOTYtMi42MDYgMS4xMTQtNCAxLjU3NFYyNC43NmMuNzM0LS4yNCAxLjUzLS43MDYgMi4zOS0xLjM3My44NjEtLjY3MyAxLjQ1Mi0xLjQ1NyAxLjc3Mi0yLjM1MXptMTUuOTQ4IDBjMS40NDggMCAyLjgyNC4zOTIgMy42NSAxLjE3My44MjguNzggMS4yNCAxLjc1MSAxLjI0IDIuOTEyIDAgLjY2LS4xMiAxLjI5LS4zNiAxLjg5YTcuMTQzIDcuMTQzIDAgMCAxLTEuMDUgMS44NzJjLS4zNC40MzMtLjk1MiAxLjA1Ny0xLjg0IDEuODctLjg4Ni44MTUtMS42ODcgMS4zNTUtMS45MjcgMS42MjItLjIzMy4yNjctLjQyMy40MDgtLjU3LjY2Mmg1Ljc0OHYzSDIxLjk4Yy4xMDctLjk4Ny40MjctMi4xOTIuOTYtMy4wNzIuNTM0LS44ODcgMS44MjUtMi4wNiAzLjQtMy41MjIgMS4yNjctMS4xOCAxLjk3Mi0xLjk4MiAyLjI1OS0yLjQwMi4zODctLjU4LjQwMi0xLjE1NC40MDItMS43MjEgMC0uNjI3LjAwOC0xLjEwOC0uMzMyLTEuNDQxLS4zMzMtLjM0LTEuMDM1LS41MS0xLjYyOS0uNTEtLjU4NyAwLTEuMDUzLjE3OC0xLjQuNTMxLS4zNDcuMzU0LS41NDYgMS4zMTYtLjYgMi4xMzdoLTMuMDM5Yy4xNjctMS41NDguOTI4LTMuMzE1IDEuODA5LTMuOTg5Ljg4LS42NzMgMS45OC0xLjAxMSAzLjMtMS4wMTF6TTE3LjAwMiAzMy4wMzZoM3YxLjkyOGMwIC44MTQtLjA3MyAxLjQ1NS0uMjEzIDEuOTIyLS4xNC40NzMtLjQwNy44OTgtLjggMS4yNzEtLjM4Ny4zNzQtLjg4LjY2Ni0xLjQ4MS44OGwtLjU0OS0xLjE2MWMuNTY3LS4xODcuOTY5LS40NDMgMS4yMS0uNzcuMjQtLjMyNy4zNjctLjUwMy4zOC0xLjA3aC0xLjU0N3oiIGZpbGw9IiNmZmYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIuNjEyIi8+PC9zdmc+Cg==',
        'parser-html.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjYuMDAxIDcuMDM0bC0yMiAuMDQzdjQ1Ljk1OGgzMnYtMzZ6bS0xMyAxM2wzIDItNiA4IDYgOC4wMDEtMyAyLTctMTB6bTEzIDBsNyAxMC03IDEwLjAwMS0zLTIgNi04LTYtOHoiIGZpbGw9IiNmZmYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIuNjEyIi8+PC9zdmc+Cg==',
        'parser-json.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjYuMDAxIDcuMDM0bC0yMiAuMDQzdjQ1Ljk1OGgzMnYtMzZ6bS05LjE3IDEwLjAwMmgxLjE5N3YzLjExYy0uOTc0IDAtMi4xLjA1Ny0yLjM4MS4xN2ExLjE0NiAxLjE0NiAwIDAgMC0uNjA2LjQ5M2MtLjEzMS4yMTctLjE5Ny41OTMtLjE5NyAxLjEzMSAwIC41NDYtLjA0IDEuNTgzLS4xMTkgMy4xMS0uMDQ0Ljg1OC0uMTU4IDEuNTU2LS4zNDIgMi4wOTMtLjE4NC41My0uNDIxLjk2OC0uNzEgMS4zMTUtLjI4MS4zNDctLjcxNi43MDUtMS4zMDMgMS4wNzguNTE3LjI5NS45MzkuNjQyIDEuMjYzIDEuMDQuMzM0LjM5MS41ODguODY5Ljc2NCAxLjQzMy4xNzUuNTYzLjI5IDEuMzE4LjM0MiAyLjI2M2E4Ni45IDg2LjkgMCAwIDEgLjA5MiAyLjc1NmMwIC41NzMuMDcuOTcyLjIxIDEuMTk4LjE0LjIyNS4zNS4zOTUuNjMxLjUwNy4yOS4xMjIgMS40MDguMTgyIDIuMzU2LjE4MnYzLjEyMUgxNi44M2MtMS4xODUgMC0yLjA5My0uMDk1LTIuNzI1LS4yODVhMy42OSAzLjY5IDAgMCAxLTEuNjA0LS45MjQgMy4zIDMuMyAwIDAgMS0uODY5LTEuNjEzYy0uMTQ5LS42MzMtLjIyNC0xLjYzNC0uMjI0LTMuMDA0IDAtMS41OTYtLjA3LTIuNjMzLS4yMS0zLjExLS4xOTItLjY5My0uNDg3LTEuMTg3LS44ODItMS40ODItLjM4Ni0uMzAzLTIuNTA5LS41MzktMy4zMTYtLjU4MnYtM2MuNjQtLjAzNSAyLjY0OS0uMTkgMi45NzQtLjM0Ni4zMjQtLjE1Ni42MDUtLjQxNy44NDItLjc4MS4yMzctLjM3My4zOTgtLjgzNi40ODYtMS4zOS4wNy0uNDE3LjEwNi0xLjE0My4xMDYtMi4xNzUgMC0xLjY4Mi4wOC0yLjg1Mi4yMzgtMy41MTEuMTU4LS42NjguNDQzLTEuMjAxLjg1NS0xLjYuNDEzLS40MDggMS4wMTItLjcyOSAxLjgwMS0uOTYzLjUzNS0uMTU2IDMuNjc3LS4yMzQgMi41MjctLjIzNHptNS4xNTcgMGgxLjE5N2MxLjE1IDAgMS45OTMuMDc4IDIuNTI4LjIzNC43OS4yMzQgMS4zODguNTU1IDEuOC45NjMuNDEzLjM5OS42OTguOTMyLjg1NiAxLjYuMTU4LjY1OS4yMzggMS44My4yMzggMy41MTEgMCAxLjAzMi4wMzYgMS43NTguMTA2IDIuMTc0LjA4Ny41NTUuMjUgMS4wMTguNDg2IDEuMzkuMjM3LjM2NS41MTcuNjI2Ljg0Mi43ODIuMzI0LjE1NiAyLjMzMy4zMTEgMi45NzMuMzQ2djNjLS44MDcuMDQzLTIuOTMuMjc4LTMuMzE1LjU4Mi0uMzk1LjI5NS0uNjkuNzg5LS44ODMgMS40ODItLjE0LjQ3Ny0uMjA5IDEuNTE0LS4yMDkgMy4xMSAwIDEuMzctLjA3NSAyLjM3LS4yMjQgMy4wMDQtLjE1LjY0MS0uNDQgMS4xOC0uODcgMS42MTNhMy42OSAzLjY5IDAgMCAxLTEuNjAzLjkyNGMtLjYzMi4xOS0zLjkwOS4yODUtMi43MjUuMjg1aC0xLjE5N3YtMy4xMjFjLjk0NyAwIDIuMDY2LS4wNiAyLjM1Ni0uMTgyLjI4LS4xMTIuNDktLjI4Mi42My0uNTA4LjE0LS4yMjUuMjExLS42MjUuMjExLTEuMTk3IDAtLjM5OS4wMy0xLjMxNi4wOTItMi43NTYuMDUzLS45NDUuMTY2LTEuNy4zNDItMi4yNjQuMTc1LS41NjMuNDMtMS4wNDEuNzY0LTEuNDMxYTQuNDM0IDQuNDM0IDAgMCAxIDEuMjYzLTEuMDQxYy0uNTg3LS4zNzMtMS4wMjItLjczMS0xLjMwMi0xLjA3OC0uMjktLjM0Ny0uNTI3LS43ODYtLjcxMS0xLjMxNS0uMTg1LS41MzctLjI5OC0xLjIzNS0uMzQyLTIuMDk0LS4wOC0xLjUyNi0uMTItMi41NjMtLjEyLTMuMTA5IDAtLjUzOC0uMDY1LS45MTQtLjE5Ny0xLjEzYTEuMTQ2IDEuMTQ2IDAgMCAwLS42MDUtLjQ5NWMtLjI4LS4xMTMtMS40MDctLjE3LTIuMzgtLjE3eiIgZmlsbD0iI2ZmZiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9Ii42MTIiLz48L3N2Zz4K',
        'parser-xml.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjYuMDAxIDcuMDM0bC0yMiAuMDQzdjQ1Ljk1OGgzMnYtMzZ6bS0xMyAxM2wzIDItNiA4IDYgOC4wMDEtMyAyLTctMTB6bTEzIDBsNyAxMC03IDEwLjAwMS0zLTIgNi04LTYtOHoiIGZpbGw9IiNmZmYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIuNjEyIi8+PC9zdmc+Cg==',
        'parser-yaml.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjYuMDAxIDYuOTg3bC0yMiAuMDQzdjQ1Ljk1OGgzMlYxNi45ODd6TTEwLjU2NyAxOS4zNjJoNS4zNTJjLjc2OCAwIDEuMjgyLjEwNCAxLjU0My4zMTMuMjczLjIwOC40MS41NzMuNDEgMS4wOTMgMCAuNTIxLS4xNjMuODg2LS40ODggMS4wOTQtLjMxMy4yMDktLjg5Mi4zMTMtMS43MzkuMzEzaC0uNjQ0bDQuNzI2IDguNDc3IDQuOTAzLTguNDc3aC0uODAxYy0uNzAzIDAtMS4xOTEtLjEwNC0xLjQ2NS0uMzEzLS4yNzMtLjIwOC0uNDEtLjU3My0uNDEtMS4wOTQgMC0uNTQ2LjExNy0uOTE4LjM1Mi0xLjExMy4yMzQtLjE5NS44MjYtLjI5MyAxLjc3Ny0uMjkzaDMuNTk0Yy45OSAwIDEuNjIuMTA0IDEuODk0LjMxMy4yODcuMTk1LjQzLjU2LjQzIDEuMDkzIDAgLjUyMS0uMTQzLjg4Ni0uNDMgMS4wOTQtLjI3My4yMDktLjguMzEzLTEuNTgyLjMxM2gtLjMxMmwtNi42NCAxMS4zODd2Ni4yMTFoMi44NWMxLjAwMyAwIDEuNjQxLjA5OCAxLjkxNS4yOTMuMjg2LjE4Mi40My41MzQuNDMgMS4wNTUgMCAuNTM0LS4xNDQuOTA1LS40MyAxLjExMy0uMjc0LjE5NS0uODM0LjI5My0xLjY4LjI5M2gtOS4yNzdjLS44NDcgMC0xLjQwNi0uMDk4LTEuNjgtLjI5My0uMjczLS4yMDgtLjQxLS41OC0uNDEtMS4xMTMgMC0uNTIxLjE1LS44NzMuNDUtMS4wNTUuMzEyLS4xOTUuOTUtLjI5MyAxLjkxMy0uMjkzaDIuODMyVjMzLjI5bC02LjUwNC0xMS4xMTRoLS4zMzJjLS43ODEgMC0xLjMxNS0uMTA0LTEuNjAxLS4zMTItLjI4Ny0uMjA5LS40My0uNTczLS40My0xLjA5NCAwLS40ODIuMTE3LS44MzMuMzUxLTEuMDU1LjI0OC0uMjM0LjYyNi0uMzUxIDEuMTMzLS4zNTF6IiBmaWxsPSIjZmZmIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iLjYxMiIvPjwvc3ZnPgo=',
        'range.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNOC4wMDMgNDIuMDA3aDV2LTE4aC01ek04LjAwMyAyMC4wMDZoNXYtNWgtNXpNMjUgNTIuMDA3aDh2LTI5aC04ek0yNSAxNS4wMWg4di04aC04eiIgZmlsbD0iI2ZmZiIgc3Ryb2tlPSJub25lIi8+PHBhdGggZD0iTTE1LjgxOSAxNS42MzlsNi4yOTMtMi41MTdNMTUuMTkgNDIuMzg1bDcuMjM2IDMuNzc1IiBmaWxsPSJub25lIiBzdHJva2U9IiNmZmYiIHN0cm9rZS13aWR0aD0iMS4yNTg2MiIvPjwvc3ZnPgo=',
        'rbe.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACMAAAAjCAYAAAAe2bNZAAAABmJLR0QAAAAAAAD5Q7t/AAAACXBIWXMAAAsTAAALEwEAmpwYAAAAB3RJTUUH3wcPFiwJnbnE1AAAAIlJREFUWMPtl7sJgEAQRGcPYwMbELQni7AJW7QYEzEYYwX1vog4L13YeWw0CwjxR0hOjKCEiC8LyZXkTLIvIWIBMiPJ1ne3xVzlsMDMrubn2RMu5UqhYUVlciMZyUhGMpKRjGQk87ZMauGuPAIaABuADsCQMzyoA6eExVRSd/eKRHrUubuxEJ9gB2tHwAJpckKMAAAAAElFTkSuQmCC',
        'redis.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAYAAAAsEj5rAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAG7AAABuwBHnU4NQAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAAJdSURBVEiJ7ZVNSFVREMd/zxQL2kSBQl+4qSgoKVxKrSoo+lgNLdUylSzaJLWpNhG0SPuwoIW0sTvRIhShTSRRELTQQEOjoiCoJLEPi1Ly3+KdZ+c9nwbiIqiBw+XMnf/vMnPmzE0lScJcWsGc0v4D58QK/xRgZkXA0rD94u7DswKa2QrgIFADlAT3TzPrAJrd/X4+XSruQzNLAduBemAH6ZK8B7qAcWA1sCWE9wAtwA13H5uEJEmCpCWSjkl6od/WLckkFSVJQmZJ2iCpTdL3EPdO0klJJUmSTKb8BigGPgOXgCvu/jRfSu7+BKgys6aQST1wCjgOzM8Ai4FeoNLdR6eraw54CDhtZmeBh8AmyD6UcuCRmTUD7e7+bSagmRUCVUAdsDHjzwAvA/uAdcA14JyZXQeuuvtADmgRcAA4BCwP7g/ATWDyUBSK3CHpoqRX0eHcldQoqU5Sq6TR4B+WdEvSPUljkpQkSRbwmaSKsC+QtFNSl6SfyrZ+SbWSFoTYckmDucC+SNAjqToSlEnaE1Zl9MHdkh5Eur4YOBi9GA/PEUnnJa2KenChpMOSnoeYiUg3mJvygKQKSSWSTkh6HYn6JfVK+hR8X0M91wTNQCbleNqsDC2wzN3PAGXALuAOsBgoBd4CTSGmIehqgjarbRpJd3w1UG1mj4HWdP96Z54e3GpmR4FtQAp4CVyAqcNhM9AA7AWKgBGgDbhNejisB44Aa4OkG2gGOt19YgowApcC+4HaqHkz9gNoB1rCvc6yvMAIPI/0GMtcrY+kr+XQdJoZgbOxv/8n9Q8CfwE7dg5XDmjPIwAAAABJRU5ErkJggg==',
        'rpi.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSIjZmZmIiBzdHJva2Utd2lkdGg9Ii4xMzgiPjxwYXRoIGQ9Ik0yMC4yMSAyMC45OGMyLjA5Ni0uMDIzIDQuNjk0IDEuNTYyIDQuNjgzIDMuMDU4LS4wMSAxLjMyLTEuODI0IDIuMzktNC42NjcgMi4zNy0yLjc4NC0uMDM0LTQuNjU2LTEuMzQ0LTQuNjUtMi42MjMuMDA1LTEuMDUzIDIuMjcxLTIuODY2IDQuNjM0LTIuODA1ek0xMy4wNyAyMS44N2MuNDY5LS4wMDkuOTU0LjAyOCAxLjQ0OS4xMTEgMS40NTguMjQ1LTYuOTkgNy42MjMtNy4xMiA1Ljk3Ny0uMTE2LTMuNzU2IDIuMzktNi4wMjcgNS42NzEtNi4wODh6TTI2LjkxIDIxLjk5YzMuMjguMDYxIDUuNzg3IDIuMzMgNS42NyA2LjA4Ni0uMTMgMS42NDUtOC41NzctNS43My03LjExOS01Ljk3NWE3LjgzIDcuODMgMCAwIDEgMS40NDktLjExMXpNMjUuNzYgMjYuNTljMS41Ni4xNDMgMy4xNDMgMS4wOCA0LjE3NSAyLjY0MyAxLjY1MiAyLjUgMS4yNyA1LjY1Ni0uODU1IDcuMDQ4LTIuMTI1IDEuMzkyLTUuMTg1LjQ5Mi02LjgzNy0yLjAwOC0xLjY1Mi0yLjUtMS4yNjktNS42NTYuODU1LTcuMDQ4Ljc5Ny0uNTIyIDEuNzI1LS43MiAyLjY2Mi0uNjM1ek0xNC43IDI2Ljg0Yy45MzctLjA4NiAxLjg2NS4xMTMgMi42NjEuNjM1IDIuMTI1IDEuMzkyIDIuNTA4IDQuNTQ4Ljg1NiA3LjA0OC0xLjY1MiAyLjUtNC43MTIgMy4zOTctNi44MzcgMi4wMDUtMi4xMjQtMS4zOTItMi41MDctNC41NDUtLjg1NS03LjA0NSAxLjAzMi0xLjU2MyAyLjYxNC0yLjUgNC4xNzUtMi42NDN6TTMzLjA1IDI5LjZhLjcyOC43MjggMCAwIDEgLjIwNC4wMjZjMy44MDYgMi4xNzMgMy4xNDUgNy4wMSAxLjA5MiA4LjY2LTEuODA4LjgwNC0zLjI5LTguNjUzLTEuMjk2LTguNjg2ek02Ljk1IDI5LjczYzEuOTk0LjAzMy41MTIgOS40OS0xLjI5NiA4LjY4Ny0yLjA1My0xLjY1MS0yLjcxNC02LjQ4NiAxLjA5Mi04LjY2YS43MzguNzM4IDAgMCAxIC4yMDQtLjAyN3pNMjAuMyAzNi4yM2MyLjgzMi0uMDE0IDUuMTQxIDIuMDkzIDUuMTU2IDQuNzA0di4wNDljLjAxNSAyLjYxLTIuMjY5IDQuNzM4LTUuMSA0Ljc1Mi0yLjgzMi4wMTQtNS4xNDEtMi4wOS01LjE1Ni00LjcwMWEyLjk5NiAyLjk5NiAwIDAgMSAwLS4wNTFjLS4wMTUtMi42MTEgMi4yNjgtNC43NCA1LjEtNC43NTN6TTMxLjY2IDM4LjAyYy40LS4wMTEuNzc3LjEwMiAxLjExNS4zNjQuOTEuOTA3IDEuNDQzIDQuMzItLjE1IDYuMzY2LTIuMTk1IDMuMDQ1LTUuMTY1IDMuMTY0LTYuMjcyIDIuMzE2LTEuMTU3LTEuMDkyLS4yNzQtNC40ODIgMS4zMTMtNi4zNCAxLjM2MS0xLjUzOCAyLjc5My0yLjY3NSAzLjk5NC0yLjcwNnpNOC42NSAzOC43NGMxLjI5LjA1NSAyLjgzNiAxLjA3NiA0LjA5OSAyLjU0IDEuNDY2IDEuNzY4IDIuMTM1IDQuODcyLjkxIDUuNzg4LTEuMTU3LjY5OC0zLjk2OC40MDktNS45NjctMi40NjMtMS4zNDctMi40MDktMS4xNzUtNC44Ni0uMjI5LTUuNThhMi4wNyAyLjA3IDAgMCAxIDEuMTg3LS4yODV6TTIwLjM1IDQ3LjIxYzIuMDYtLjA5IDQuODI0LjY2MyA0LjgzIDEuNjYyLjAzMy45Ny0yLjUwOCAzLjE2My00Ljk2NyAzLjEyLTIuNTQ3LjExLTUuMDQ1LTIuMDg1LTUuMDEyLTIuODQ2LS4wMzgtMS4xMTYgMy4xMDItMS45ODcgNS4xNDktMS45MzZ6TTM1LjEzIDExLjAzYy0uNTY5IDcuMzU2LTcuNDA5IDE0LjEyOC0xMS42MjkgNi45NzEgMS4zNjMtMS41MiAzLjg1My0zLjMwNiA4LjEzMy01LjUxMy0zLjMzIDEuMTMyLTYuMzM1IDIuNjQtOC44NSA0LjcxNi01LjgzOC00LjI5NiA0LjczNC05LjY3NSAxMi4zNDYtNi4xNzR6Ii8+PHBhdGggZD0iTTUuNDIgMTEuMDNjLjU2OSA3LjM1NiA3LjQwOSAxNC4xMjggMTEuNjI5IDYuOTcxLTEuMzYzLTEuNTItMy44NTMtMy4zMDYtOC4xMzMtNS41MTMgMy4zMyAxLjEzMiA2LjMzNSAyLjY0IDguODUgNC43MTYgNS44MzgtNC4yOTYtNC43MzQtOS42NzUtMTIuMzQ2LTYuMTc0eiIvPjwvZz48L3N2Zz4=',
        'serial.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNNC41IDQ3LjVoNGwuMDQtMzQuOTk1TDE5LjUgMTIuNXYzNWgxMXYtMzVoNSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2UtbGluZWNhcD0ic3F1YXJlIiBzdHJva2Utd2lkdGg9IjUiLz48L3N2Zz4K',
        'sort.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjAuMDAxIDE5Ljk1NWwtNy41LTguMTc4LTcuNSA4LjE3OGg1djI4aDV2LTI4ek0zNS4wMDEgMzkuOTU1bC03LjUgOC4xNzctNy41LTguMTc3aDV2LTI4aDV2Mjh6IiBmaWxsPSIjZmZmIiBzdHJva2Utd2lkdGg9Ii41MzEiLz48L3N2Zz4K',
        'split.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTYuMDAxIDM5Ljk5bC0uMDMyLTE5Ljk1Ny0xMS45NjguMDE3djE5Ljk4M2wxMi0uMDQ1TTM0LjAwMSAyOC4wMjdsLTQgLjAwNHYzLjk5N2w0LS4wMU00MC4wMDEgMjguMDI3bC00IC4wMDR2My45OTdsNC0uMDFNMjcuMDAxIDMwLjAyN2wtNy03Ljk4NnYxNS45ODZNMzQuMDAxIDIwLjAyN2wtNCAuMDA0djMuOTk3bDQtLjAxTTQwLjAwMSAyMC4wMjdsLTQgLjAwNHYzLjk5N2w0LS4wMU0zNC4wMDEgMzYuMDI3bC00IC4wMDR2My45OTdsNC0uMDFNNDAuMDAxIDM2LjAyN2wtNCAuMDA0djMuOTk3bDQtLjAxIiBmaWxsPSIjZmZmIiBzdHJva2Utd2lkdGg9Ii42MTIiLz48L3N2Zz4K',
        'status.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMCAzMGg5bDMuNS0xMCA1IDI1IDUuMTI1LTMwTDI3LjUgNDAgMzEgMzBoOSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2UtbWl0ZXJsaW1pdD0iNi41IiBzdHJva2Utd2lkdGg9IjQiLz48L3N2Zz4K',
        'subflow.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjUgMjUuOTRoN2MuNTggMCAxLS40MiAxLTF2LTJjMC0uNTgtLjQyLTEtMS0xaC03Yy0uNTggMC0xIC40Mi0xIDF2MmMwIC41OC40MiAxIDEgMXptLTE3IDEyaDdjLjU4IDAgMS0uNDIgMS0xdi0yYzAtLjU4LS40Mi0xLTEtMUg4Yy0uNTggMC0xIC40Mi0xIDF2MmMwIC41OC40MiAxIDEgMXptLS40MTYgMTFDNS42MjQgNDguOTQgNCA0Ny4zMTUgNCA0NS4zNTZWMTQuNTIyYzAtMS45NiAxLjYyNS0zLjU4MiAzLjU4NC0zLjU4MmgyNC44MzJjMS45NiAwIDMuNTg0IDEuNjIzIDMuNTg0IDMuNTgydjMwLjgzNGMwIDEuOTYtMS42MjUgMy41ODQtMy41ODQgMy41ODR6TTMyIDM2Ljk0SDE5YzAgMi4xOS0xLjgxIDQtNCA0SDd2NC40MTZjMCAuMzUuMjM1LjU4NC41ODQuNTg0aDI0LjgzMmMuMzUgMCAuNTg0LS4yMzUuNTg0LS41ODR2LTguNDE3em0xLTJ2LTZoLThjLTIuMTkgMC00LTEuODEtNC00aC0xYy00LjMzMy0uMDAyLTguNjY3LjAwNC0xMyAwdjZoOGMyLjE5IDAgNCAxLjgxIDQgNGgxM3ptMC0xNnYtNC40MThjMC0uMzUtLjIzNS0uNTgyLS41ODQtLjU4Mkg3LjU4NGMtLjM1IDAtLjU4NC4yMzMtLjU4NC41ODJ2OC40MTdjNC4zMzMuMDAyIDguNjY3LjAwMSAxMyAuMDAxaDFjMC0yLjE5IDEuODEtNCA0LTRoOHoiIGNvbG9yPSIjMDAwIiBmaWxsPSIjZmZmIi8+PC9zdmc+Cg==',
        'swap.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSIjZmZmIj48cGF0aCBkPSJNMTIuNzg3IDI2LjQzMkw5LjUgMTguMDAzaC00LjV2LTVoOGwyLjI4NiA2LjI4Nm01LjM1NyAxNC4yODZsMy4zNTcgOC40MjhoNHYtOGw3IDEwLjUtNyAxMC41di04aC03LjVsLTIuMzU3LTYuMjg2Ii8+PHBhdGggZD0iTTEzLjAwMSA0Ny4wMDNsMTAuODU3LTI5aDQuMTQzdjhsNy0xMC41LTctMTAuNXY4aC03LjVsLTExIDI5aC00LjV2NXoiLz48L2c+PC9zdmc+',
        'switch.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNNS4wMDEgMjcuMDA2djZsMTAuMTItLjAxNCAzLjAyMyA3LjcyOCAyLjM1NyA2LjI4Nmg3LjV2OGw3LTEwLjUtNy0xMC41djhoLTRsLTMuMzU3LTguNDI5Yy0uNDc1LTEuMjY3LS45My0yLjQzNS0xLjI5NS0zLjYwMWw0LjUxLTExLjk3SDI4djhsNy0xMC41LTctMTAuNXY4aC03LjVMMTUuMDk4IDI3eiIgZmlsbD0iI2ZmZiIgc3Ryb2tlPSJub25lIi8+PC9zdmc+Cg==',
        'template.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMzAuMDQxIDQ3LjkxdjMuNDg1aC0xLjVxLTYuMDI3IDAtOC4wODQtMS43OS0yLjAzMy0xLjc5Mi0yLjAzMy03LjE0VjM2LjY4cTAtMy42NTUtMS4zMDctNS4wNTgtMS4zMDYtMS40MDQtNC43NDMtMS40MDRoLTEuNDc2di0zLjQ2aDEuNDc2cTMuNDYgMCA0Ljc0My0xLjM4IDEuMzA3LTEuNDA0IDEuMzA3LTUuMDF2LTUuODA4cTAtNS4zNDkgMi4wMzMtNy4xMTYgMi4wNTctMS43OSA4LjA4My0xLjc5aDEuNTAxdjMuNDZoLTEuNjQ2cS0zLjQxMiAwLTQuNDUzIDEuMDY1LTEuMDQgMS4wNjUtMS4wNCA0LjQ3N3Y2LjAwMnEwIDMuOC0xLjExNCA1LjUxOC0xLjA4OSAxLjcxOS0zLjc1IDIuMzI0IDIuNjg1LjY1MyAzLjc3NSAyLjM3MSAxLjA4OSAxLjcxOSAxLjA4OSA1LjQ5NHY2LjAwMnEwIDMuNDEyIDEuMDQgNC40Nzd0NC40NTMgMS4wNjV6IiBmaWxsPSIjZmZmIiBzdHJva2U9IiNmZmYiIHN0cm9rZS13aWR0aD0iLjcxOSIvPjwvc3ZnPgo=',
        'timer.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBjb2xvcj0iIzAwMCIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTU0MCAtOTg3LjM2KSI+PHBhdGggZD0iTTU2NS40MyAxMDAxLjljNi41NjIgMi4wODkgMTEuMzE2IDguMjMzIDExLjMxNiAxNS40ODggMCA4Ljk3NS03LjI3NSAxNi4yNS0xNi4yNSAxNi4yNXMtMTYuMjUtNy4yNzUtMTYuMjUtMTYuMjVjMC0yLjgwMi43MS01LjQzOCAxLjk1OC03Ljc0IiBmaWxsPSJub25lIiBzdHJva2U9IiNmZmYiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLXdpZHRoPSIzIiBzdHlsZT0iaXNvbGF0aW9uOmF1dG87bWl4LWJsZW5kLW1vZGU6bm9ybWFsIi8+PGNpcmNsZSBjeD0iNTYwIiBjeT0iMTAwMS40IiByPSIxLjUiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2Utd2lkdGg9IjMiIHN0eWxlPSJpc29sYXRpb246YXV0bzttaXgtYmxlbmQtbW9kZTpub3JtYWwiLz48cGF0aCBkPSJNNTYwIDEwMTQuNGMtMS4yMDYgMC0xMS0xMC45OTktMTIuMzU0LTkuOTc1UzU1NyAxMDE2LjE0OCA1NTcgMTAxNy40czEuMzYgMyAzIDMgMy0xLjM2MSAzLTMtMS43OTQtMy0zLTN6IiBmaWxsPSIjZmZmIi8+PC9nPjwvc3ZnPgo=',
        'trigger.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNNC41IDQ3LjQ2aDRsLjA0LTM0Ljk5NSAxMC45Ni0uMDA1djM1aDE2IiBzdHJva2U9IiNmZmYiIHN0cm9rZS1saW5lY2FwPSJzcXVhcmUiIHN0cm9rZS13aWR0aD0iNSIgZmlsbD0ibm9uZSIvPjwvc3ZnPgo=',
        'watch.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMzU1IC03MDQuMzYpIj48Y2lyY2xlIHRyYW5zZm9ybT0idHJhbnNsYXRlKC00My4wOTEgLTQ0Ljc1Mikgc2NhbGUoLjgxODE4KSIgY3g9IjUwNS41IiBjeT0iOTQxLjg2IiByPSIxNC41IiBjb2xvcj0iIzAwMCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjQiLz48cGF0aCBkPSJNMzc3LjYyIDczNy44Nmw4Ljg3NyAxNS41IiBmaWxsPSJub25lIiBzdHJva2U9IiNmZmYiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLXdpZHRoPSI2Ii8+PC9nPjwvc3ZnPgo=',
        'white-globe.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjAgMTJhMTggMTggMCAwIDAtMTQuMjQ2IDcuMDMzbDIuNTI3Ljg0NCAxLjk4My0xLjc5NyA0Ljg5LTMuNzE1Ljk5LjkzLTQuMDg1IDEuOTE4LS4wNjMgMi40MTYgMy4yMi0uODA1Yy45NS0uNjggMS44OTktMS4zNjQgMi44NDktMi4wNDVsLS4yNDktMi4yOWgxLjM2NGMxLjUwNi0uNTE3IDMuMDEzLTEuMDMyIDQuNTItMS41NDhsMS4zNDEgMS4zMjUtLjM1MSAxLjk1Ny0yLjA0My0uMTg2IDEuOTgyIDIuNjYyLTIuNDc3IDEuODU4di0xLjYxbC0yLjI5LjEyM2MtLjg2OC42Ni0xLjczNSAxLjMyMi0yLjYwMiAxLjk4M2wtLjM3MSAzLjM0My0zLjA5Ni40OTctMS4wNTMgMi40MTQuNDk0LjQ5NiAxLjE3OC0uMzEgMS4yMzgtMS40MjUgMi4xMDYuMzcxIDEuMTEzIDEuMjM5YzEuNTY5LjY5MSAzLjEzOSAxLjM4MiA0LjcwNyAyLjA3NEgxMS4wNjhsLTEuNjcyIDEuNDU1LS4zMSAyLjY2MiAxLjc5NyAyLjg1IDQuNTgyLjg2Ny45OSAyLjY2Mi0uMzcxIDMuMDk2IDIuMTA1IDEuNjEgMy4yODEuMzFMMjUgNDMuMTU4bC4zNy0xLjYxLjU2LTIuMDQ0Yy40OTUtLjQ5NS45ODgtLjk5MSAxLjQ4NC0xLjQ4NmwuMTI1LTEuNjctMi44NS0xLjY3Mi0xLjQ4NC0yLjE2OCAxLjU0Ny40OTYgMi40MTYgMi40MTQgMi4zNTEtMS4zLjE4Ni0yLjY2My0yLjQxNC0uMzcxLjEyMy0xLjMzMmg0LjY0NGwxLjQyNCAyLjJjLjU3OC4zMDkgMS4xNTcuNjE3IDEuNzM1LjkyN2wtLjI0OS0zLjEyN2gxLjIzOWwxLjMgMy40MzcuNDA1LTEuNDJBMTggMTggMCAwIDAgMzggMzBhMTggMTggMCAwIDAtMTgtMTh6TTIuOTU3IDMzLjgwOWwtLjUxOC4wNDNhMTggMTggMCAwIDAgMi42NzYgNi4yMzhjLjIxLS42MjguNDE4LTEuMjU2LjYyNy0xLjg4NXYtMi4yOUw1IDM0LjI0MmwtMi4wNDMtLjQzNHptMjUuNTI3IDEyLjA0OWwtNS40OTYgMS44ODlhMTggMTggMCAwIDAgNS40OTYtMS44ODl6IiBjb2xvcj0iIzAwMCIgZmlsbD0iI2ZmZiIgc3R5bGU9Imlzb2xhdGlvbjphdXRvO21peC1ibGVuZC1tb2RlOm5vcm1hbCIvPjwvc3ZnPg==',
        'parser-markdown.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB4AAAAoCAYAAADpE0oSAAAABmJLR0QA/wD/AP+gvaeTAAAB7UlEQVRYw+2VPWhUQRSFv/NcloTFxCRCsBItlNiksrQxtUIKC7W2tFOwEIIoapFCtFFsokmRQmzSJ4WxVgsVF1kkEUkwKqgxPyQem1kYhk3eIiEozIHHm3vveffOvDl3BjIyMjIy/nWoObB9EOiJYuuS3qQf2O4CDgEF4OBuSPoe4gKOAh1RjSVJ87RIVtget70QPXXbZxJep+37Ib4Y3nO2z0ecHtuzSa7xtGYlGu8F+iO7H7hi+4Wk92ElF4CzQFfEWwGqkV0AfVEuA7W0cFGyFYPAiO0acAK4mBT9a1RK4nuAYeA1cBI4vFPiqrTBqQGXw0qL3SwM0FtGsN0dFNwZd0tT2bb3Bf+KpNXtCv8Moqkm/i9AdzJpAbeBA8HuS2IDwBjwG5iyPbbdr/sETAdyPJnHwHq6YKAODAGngP1J/EjwDwIfJLkoOVxuAo1gbwBPgtDUgj8BzGwRE7AK3JU0U9pOkp4BN4AFYBa4lfyBmPsZGAHetQhvAk+Bh+32McAk8AC4Kqlewn0J3AO+Jf63wKikX20XlrQGXJf0vA2ugUdhSzaC+ytwTdKrrdrpB7CYqLeZcDO+PIClSO1rsdgkLdu+AxwHjgUxTu3k7aRo/xqSlhPeOeA0cEnSx127b21Xw6GSkZGRkfGf4g8tS8n281i76AAAAABJRU5ErkJggg==',
        'ui_button.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAYAAAAsEj5rAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAG7AAABuwBHnU4NQAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAADNSURBVEiJ7ZQxCsJAEEX/hhSeQhux9gSSe3gBwcIDeDGx9CYWNvYRi8CzMAlr3M0uWYsI+d3A7Pt/ZmClSf8joABK3iqBIhXYQhp4KpC+2qcsyXV0QL7lPhawtC7aKsLAfSzgAhy6aWJT+0YZtM8usIE8JG2GAH0uRWeH26EJXQ1r4A7MfwKsm47AGTAhWCwwqy+/T05nNa9CH4ILGBwpZGyM+WDkoQeSbpIqqz4ZY3Y+wxhgJWlh1bO+5hhgLulq1U9fOilxh939TRqpXsa932DLVhSzAAAAAElFTkSuQmCC',
        'ui_chart.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAYAAAAsEj5rAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAG7AAABuwBHnU4NQAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAADVSURBVEiJ7dQva0JhFAdg2bJYZGUywzQNs7DkBxismvwkC8Mug0XrwG6xmtYWjWZZUIMG94ftMWi4iPd6r/c2/cUD5+Ec3sOby51zIkExa1BW1kWKIe5CN0s6IfIY4z0xiKs9tTf84j4RiCI+UQ/UWjZ5ilohDOxsmycoo4IFhrhMBKKEFQaYY4QPTHEdikWAXXzhBg184x+Pkdg+EFX84CVQa+L1IBYC9rDcfWHEu9sgiBr+0I7VHAPsY4ZCVuAtHo7GdsG0OfpzOAhKl+esBzvnpLIGJQw3hKYULUMAAAAASUVORK5CYII=',
        'ui_colour_picker.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAYAAAAsEj5rAAAABmJLR0QA/wD/AP+gvaeTAAAACXBIWXMAAAsTAAALEwEAmpwYAAAAB3RJTUUH4AwQFgsvH/cw7AAAAhdJREFUSMftlU1LlFEYhq/zopVgMuEipA8IAyGKIpOQIDAiamO0ahFUq/oDBf2Cdi2CCIQg6C9ELVr0SQW5iAxs00bQrEgwGct0Zq42z9jrNOI70Sq6V+frvs9znvN8wH/kobbMSQVEEyBASqk1QZWUEmoHcAIYBHYAs8Bb4BkwllKq1M+u+Tz1gPpUrfo7vqg31Z2FXKIOqJNBrqn31RtquUF4Sj20lliX+ipHeqxuVFGvxQU1dTb2Z9SjjTpZEACGgf7c3hwwH36aDH8/SCmVgJNACbiubmtm3Tr1Sdz8Ta2o8+oF9ZT6Pvauxvn16lysjTQT7Ak/vVOPqGdD8If6PeeGCfWgelFdzD29t1Fwr7qkXqnHnvrS4rgcHLLQ7AIyYEvMS0BHCwkyDLSllGiLhSWgCpxXNwFbgd0tCPaFUTN1Cz8BFaATOANsB8aAWkHBTqBDbcsLfo3xa2AIOAw8LCiYRVgtCy4Ad2M8nlKaSCmVgdHV8gC4DdyLeTleU83/9L5c6PSrfeqLVX51Ud2jHo/5m8i0rDF8RuLAR3U6Uq0ZFtRBtVt9rl6KMrey0tRqtR51vEDcVdWh4Har7XlnLte1LMumgXPAhwIfsSu4MxF2vwRXVNyURoHTwOc1CnM1xylUaHvVW7mczaOsbi7cU3KtoB3YDxwDBoANwBRwB3jUzLJUsPvlXZOllCp/tZX+SXv9h/ET4N13p8IOyEcAAAAASUVORK5CYII=',
        'ui_date_picker.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAYAAAAsEj5rAAAABmJLR0QA/wD/AP+gvaeTAAAATklEQVRIx2NgGAUjFPz///8/uWoYSTEEH2BkZGTEaSOpLsSqnhIXIutloZahNHMhE7VTCBO5gU/QR0PLy8R4cwR6eegmbNrl5VEwCogHAB0Cc6jSgYOVAAAAAElFTkSuQmCC',
        'ui_dropdown.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAYAAAAsEj5rAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAG7AAABuwBHnU4NQAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAABpSURBVEiJ7ZS7CoAwEARnRfxrK//awrU6CRYhkLNQM9UVy9wjEBh8HwHY3lNk0jJliErShXO2OIQHsHW61qvKeJRwPHbDspMBJCnqGpJUFZaBe7iFsXI/f17Z9loLthIT9n4MWY7BKzgBTP0qup60jeAAAAAASUVORK5CYII=',
        'ui_form.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAYAAAAsEj5rAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAIpJREFUeNpiYBgFgw4w/v//vwFI/6KSeWwgA/8DGdVUMrCVAWogVQDILBYoo4FahjJRPVao7WVwpDACAbrXgUINxAYFSC3MQEJerifCvHqivUxMcCCrIcbLcDm84YbQ/5++sTzqZaK8zIIm2YAlsTZQMy83EmFGI03zMqz4qhq0VcBorToIAUCAAQDBm54wNDH87wAAAABJRU5ErkJggg==',
        'ui_gauge.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAYAAAAsEj5rAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAG7AAABuwBHnU4NQAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAAF4SURBVEiJ7ZTPK0RRHMXPnUSywGgshpXxLxgW2LBTytLKgoUiRcmOLJSyY6dEyX8wmq2FhYU1hfzYSGpmYzTNLHws5jtczzM/rOfU69s953vO/d7Xu09qoIG64SqJQJekIUlxo54lXTjnMnXtAiSBUyAPFANPHkgBA1UnBCKStiStmFaQdC7p3lr6JA1LapGEpB1J6865j78mO7ApcsAG0B7S0wFsAu/Wu/9X2II1ZICRGl7LKJA1z3xQjAKvJk5WC/N8U+Z5ATp9YcmEVK1hnjdt3kVJihg/YfWo3kBJh4EMCXiyXeLhnh8TDQLT3rrHvI9+U87I5hoCr4B+b91i3jfp+8hZq9EqYXOS2pxzdx5d9mT9wFuroV+/hbVKWpZ0FpCSVm/8wLTVmQoDbqt0U44DfNmT/mKAbvtIC8BYyHS9wANwDTR5/Lh3GWJB05qJl0DwjqcoIeVxznqLwOqv8wARYA9IhGgx4ASYDfAJYNd+Kg008F98AoTJY9ZKCu6sAAAAAElFTkSuQmCC',
        'ui_numeric.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAYAAAAsEj5rAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAG7AAABuwBHnU4NQAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAAEUSURBVEiJ7dK9LgRhFIfxsz4SttgaEZ1CJEoNCYVoRUeLRqfYGxCJULoFoZNIFLqtRKFQuQFBrbIivn4K7zKZ3UVCoZinOjln/s97ZuaNKCgoaAa96Go3HMAtNjO9ZVzjAWcYTf0KjvCMe6zlZfO49M5m6g2mwC5mcYVamlXxiDns4QVDWeELdnLCPqw0HkQNF6nuwXCq1/GE/qxwGJ1ZYe4NZlJoI9ffTZlqq2/YUogp1HGKcm42ntlw+lshJnCHE1Qy/RFMprqcclutf/dnqBIRBxHRHRGHEbGAeqlU2o+I5YhYxWJEjKXI+ZcbYkkzN43DcIzXdKW2UfpqwR/h/WJ3/1rUjo8V4S+EHX8hKSj4b7wBmFxhytCBdoQAAAAASUVORK5CYII=',
        'ui_slider.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAYAAAAsEj5rAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAG7AAABuwBHnU4NQAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAABVSURBVEiJ7dNBCgAgCARA7f9/tlOQIiJpJOEcQ0oXA2j/Q+2QiIgVIap1mhHtSGIvy87cl2wT3O1wKZVhOvcoAL4oem1sTzJMZ4588mN6bbgSGba4CZuaJByfIWmXAAAAAElFTkSuQmCC',
        'ui_switch.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAYAAAAsEj5rAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAG7AAABuwBHnU4NQAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAAEJSURBVEiJ7ZNNSsNQFEbPc9AKLkAHgh35M3QLLYK0W7HqetyK0q7BUn8GohRxasBWhE6Og6byDHlpx5oDGeTm3pOb5AvU1PwH1E31Qh2rM3WeOGZ5z7naXM6HgmwXuAG2ga2S+30CE2CYn7eBI+AZ6IQQ3oqbPapfiY3e1dOSJ+qqH+pDvCnqpZolZFmZrCCdq/0QFcfAfmLmLoRwnBLm8yMgbES1VkX/sOLakgHQioWuMbSSWDip6Guv4WoDL7HwikUsythTuymT2gMOc8dPsbkiNlmZVO3lsblXG2XBvgZ2SAf7lcUHAOgAB8ATcPIr2JG0ofbVkTqt+PWm6q16pjZSr6Om5k/wDYhUJfwAsEtnAAAAAElFTkSuQmCC',
        'ui_template.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAYAAAAsEj5rAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAG7AAABuwBHnU4NQAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAAEaSURBVEiJ7dE/L4NRGAXw90W6EKMahEGMoh2wqUVC7d3EZjdZjGb1GXwIk6WpiVHMJEQwNUHjT+JncCXN9bZCGomkZ7r3nPOce3OeJOmhh38I7GC4W2GDeMLkb4b7MrgV3CBt5/lCBONEkiQnKEfSUpIkh2maCtoxxr/7WQl3eMRMpJ1iPZwLaAbvQruwDbzgErORNoo3jLVwBZzjFVtxWNUHahjJeGwNZxl8HvUwW20VGrhvt0HsY6+NNoUHNFrJSujkFqVoIMU1VjPCFkOPTVRisYCLuBNM4xlDkf+z8yvMZf0+7mQ5cJuoRb5y8NSRzwxrMefCkorhfoDtyFPELnIdwzLC+8Ky5n802CFwAEfo70pgDz38Ad4Br8tc7FtGcAwAAAAASUVORK5CYII=',
        'ui_text.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAYAAAAsEj5rAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAG7AAABuwBHnU4NQAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAAEWSURBVEiJ7ZMhS0RBFEbPyDMYhGXB5poFm2GNJpHFplXQ32AVYYO4xSIGQTAqGhQ0mGwmDQYRZJPYXGQRMYnwjsFZGQyy4YUN75SB716Gc+8wUFJSUgBqU/3qt3+oaIHfC9W62vaHN3UlbVTX1Xv1SB2L2ZR6oT6qp2otNVwGOsAi0Aa2kloG1IAW0AB21BHgEqgAm8A0sJ8aDKtz6rb6pOZqiDvM4wWoB+qLOhOnacS8qmap4TGwBzwD1wAhBJN6iGfvgbI/eQUYTw3f1TN1Ur1V85g3o8muOq921BN1VH1Vr9SFuMeb1HADmAXOgTsgqBNJ/RM4BB6AtRDCB7AEVON0XWCVgae3UFT/a+yXwn9KSckg8A2LRsxzeZWjFAAAAABJRU5ErkJggg==',
        'ui_toast.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAYAAAAsEj5rAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAG7AAABuwBHnU4NQAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAADeSURBVEiJ7ZKxCQJBFERnRQ5BUCzAxEB7sAB7EGzB6EJzE0OLsAGbMDW0AROTM9E70GcyyiknihiI3MDn/52dP8vuX6lEiT9EkCQg+4pZCFHFdfoFv1SSroYdSRNJW69PbxicnXeSZpK6tx0gBlpABAyBFZABB+d8XLmVtZF747xhBiTAHOiZ6wMLG6SOg7m+NT33JHdzyJ1+dOMSGAABaANTR9vcwJrUPdkzw8drbYAxUAdqwAhYP3sO6fW3wZq966aHUSkShxCi6otJBudGjis0e2vzE/y+YYkSf4kLDcYTu4mDJeQAAAAASUVORK5CYII=',

        'plc-read.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACMAAAAjCAYAAAAe2bNZAAABXUlEQVR4AeyUTa7CMAyEX3kCASs4A2vufxDWnAGxAQSCMiPhKolqNy6hAqlVRnEcO/7q/kz+vugaYbSHMXZm7IzWAc3vfmfquq60w971RzAo1DlQ8NEVhJheI4LpdULBpN+AqZQLjVi1bcFvDj5aMwCb7s4A5Ii8XqMLyA3TiyIzKQuGd0TJmbQpWXtmKy8LxlMsjGVhUeoP12KrMHIIZwmGHf3wsG6GxOTOTExjVZg0kGu8vDXnUkqBVBgUboZWvAmAocVYfqRFnVZhrENy91hMlObQn/qyYJhISTJtStbeWcvNgvEWs+I1EOYMCmOBmDB80z3iYZa6QJg7aGdY0NJXw0zYzndl3b21F3UGEEX/sFbhtr0Ipi1gSN8LplxJfIEVNIWW0ByiTf3DXkBraANtoVlYuTgMHzV0g07QBaJN3WGfoQO0h3bQ9aMw4eFeu3hnvABh/AgTdiO0nwAAAP//+PePKAAAAAZJREFUAwCtHPpHGrQtpgAAAABJRU5ErkJggg==',
        'plc-write.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACMAAAAjCAYAAAAe2bNZAAABY0lEQVR4AeyU3U7DMAyF2yEQcAXPwDXv/yBc8wyIG0BMW3eONHdOZadx20zb1CpHcRzH/ur+bJoLulYY72GsnVk743XA81d9Z7qua73Cln8yDAqNDhTcjwUhph+TYfoMCxrXAcP2lt5061w4/2JtwW+ObGciQFZ2gHxbfs+XhfEO1fKPwkS7w3hKgGlTss7NCQwPifQh+vS6lp3A5IrkgLgnkhxYJz88rPshMcO5GIYHmY1zifDydiVxOiYEgwLJ3Uoi+kXiG86yz3m4J+sEhoEiCZCZfrFrzQmMVyQCwlhKctGmZJ2bR2FKE+WKlO5lYc4JQmAXJgLCrywiFrbkwljBtX03A7Pho5wr3e3JnQFE+A+rC1v2ZBgr2VzfEWZumtN5fFUtdA89Q48QbeoO9hP0Cr1B79DD6WTTLA7DxwdtoR/oD6JN7WD/Ql/QJ/QB/VeF0cmj9uKdiQLo+BVGd0PbBwAAAP//lELFSQAAAAZJREFUAwBkHfpHEDPmHQAAAABJRU5ErkJggg==',
        's7-suite.svg': 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0MCA0MCI+PHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiByeD0iNCIgZmlsbD0iIzE1NjVDMCIvPjx0ZXh0IHg9IjIwIiB5PSIyOCIgZm9udC1mYW1pbHk9IkFyaWFsLEhlbHZldGljYSxzYW5zLXNlcmlmIiBmb250LXdlaWdodD0iYm9sZCIgZm9udC1zaXplPSIyMCIgZmlsbD0iI2ZmZiIgdGV4dC1hbmNob3I9Im1pZGRsZSI+Uzc8L3RleHQ+PC9zdmc+',

        // FlowFuse certified nodes (package icons, and Font Awesome 4.7 glyphs for nodes that use font-awesome icons)
        'cip.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA0MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8dGV4dCB4PSIyMCIgeT0iMzYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJBcmlhbCxzYW5zLXNlcmlmIiBmb250LXdlaWdodD0iYm9sZCIgZm9udC1zaXplPSIyMCIgZmlsbD0iI2ZmZiI+Q0lQPC90ZXh0Pgo8L3N2Zz4K',
        'modbus.png': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAYAAAAsEj5rAAAEvUlEQVRIx82WaWyUVRSGn3u/b5Z2pp0ptLbQQWMdQEKF0FYgQlBBFk1ApCAjxABGEy1BxY1NYlwaCxFRZGnlFwnCFAujiWGVKiqbiiCWTdqyFLBlaek2ne37rj8GSAtqhJDo++8m57w359xz3vcKv9/P7YTkNuO/I5w4ceK/itNvhuTqubS09NYIG4RwOUd775GerHRiYJ6urmvZUlmF3994U4Tjlr7YV+ZPLpDl60aqrt5uwrwosSUjYjbTffZ4zfiDuzYb69csD0xfcvD6XNF+bI76fHLevElztXHPzBI5w5wAbTvmY5Qvh8Qk7JNXoXseBEDt295ilK0sClSZRWZ+vnHDo0ifT3tzwfQV+qwl74qcYU4FqFAzoZ2rWG1VfNV6kejukjgZIHKHOfU5S98bd3/aMunzaVd5tPHjxwMw1muZa3ll4etG7BJEgwibC/PyHtoOr2eDVMSkYIBbIDP7IOyZmBcPI+wOZO7QvJ7myfCRLr2+v1byE8Xzsi0frtobCW5PvLz5I4JON+k52cTC35HQFqGswUYX3WSgO0rUYkc196Tp2HEc9kSSpqxB1hKMvTp1QOD5wgoJoB4f+5Lol5NofPspy5IkhXor4QPbsKgI2MFMMTFcCnSwREI0Hf2N1zpb2dJWj9q5FJkzOFEbM3oGgBzh87n0vgNGQQKqSw8GNUfoHzFYnOKkKibRrjRNKLAK2Kc0StISyQtGyUBHePLizcse8Ohwny9Ztw3v1l12vbsrgP3JzxiyYRgydIrfOwlKg3b6WqKYQJMSFLfaaFSSqelBPOcVRo/eaP1fjo9LN29m0si7vNKWeecdolOaVIC0uzEzI4QzFF7N5A1nkBCCTM0kAmTpBjMdbWTYTcJ3KpSrHswICpApaVKme9I77rIZxTSi8RIFhJQgrMCOQkehFIj24bEIqEhHcTDP1dap+gumuBKg12lY6wW7ojqLWxPI1BQnDA0NQbWh8XHQzuWIwPYHaC1JoDkRgNlwwTTPnKmTLVurKs0zJ84BhAPTKD1Rz6LzDn5psFDgaGOELQoIkoTiBUeYXD3G8loH6y4kUHHwHLH9V4a9pvJsc/mpSrnV72+kYs8mVBDj5H4qEqwYQjGjIUSKpjAUIOLbEVEwWMSYUh/mc7edIyKGqt4Rr/XQ3o3b/P4mCWB88eUS9eu+oP6Aj9mXQjwb0gl3TcYw4j3TwqBF43lhAamdrHxQ18ZjIhE58DnUgR9ajbINn1xTG+s3lRWxuU8XJsxeVGjpOQFhTQabQfTYWzTtK+fHoJVUZZDX2YK198M4hs7F1dIGzgw06Sa2oqAwMGPhoQ7iEHh/9QKj5J0SPakHWmovZFI2tn5lyKY0egajdG+KIqL3YcsrQ7pz0DyD0KQLo3h+caBo3cIb9HCCUsbbQhTMa2g4reVPmyNyH3GiCXRvHk/tDKCkRPZ46NrYqJ+/bjbKVhYVLlhXdK/fb3bQw+ulPjIkvY+WP6mA7IGjRGqqR9Vs1KQtGTzDDWprasyDuzcba9euCMz8G4FtT9jeL0b4fC7nGG+WzMrNIGZgVv1U27LpVPXWm7WAq0hRqhHYf008gZT4rbdmUu3xT073V74s6bimtwzxv//b/An60fqhJXObagAAAABJRU5ErkJggg==',
        'redis.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMi41IDUuMzQpIHNjYWxlKDAuNDUpIj48cGF0aCBkPSJNNTAsOTEuOCBMMTQsNzUuNCBMMTQsNTcuMSBMNTAsNzMuNSBMODYsNTcuMSBMODYsNzUuNCBaIiBmaWxsPSIjQTMyNDFCIi8+PHBhdGggZD0iTTUwLDczLjUgTDg2LDU3LjEgTDg2LDYzLjEgTDUwLDc5LjUgWiIgZmlsbD0iI0MyMkMyMSIvPjxwYXRoIGQ9Ik01MCw3My41IEwxNCw1Ny4xIEwxNCw2My4xIEw1MCw3OS41IFoiIGZpbGw9IiNEQzM4MkQiLz48cGF0aCBkPSJNNTAsNzEuMiBMMTQsNTQuOCBMMTQsMzYuNSBMNTAsNTIuOSBMODYsMzYuNSBMODYsNTQuOCBaIiBmaWxsPSIjQTMyNDFCIi8+PHBhdGggZD0iTTUwLDUyLjkgTDg2LDM2LjUgTDg2LDQyLjUgTDUwLDU4LjkgWiIgZmlsbD0iI0MyMkMyMSIvPjxwYXRoIGQ9Ik01MCw1Mi45IEwxNCwzNi41IEwxNCw0Mi41IEw1MCw1OC45IFoiIGZpbGw9IiNEQzM4MkQiLz48cGF0aCBkPSJNNTAsNTAuNiBMMTQsMzQuMiBMNTAsMTcuOCBMODYsMzQuMiBaIiBmaWxsPSIjREMzODJEIi8+PHBhdGggZD0iTTUwLDUwLjYgTDg2LDM0LjIgTDg2LDQwLjIgTDUwLDU2LjYgWiIgZmlsbD0iI0MyMkMyMSIvPjxwYXRoIGQ9Ik01MCw1MC42IEwxNCwzNC4yIEwxNCw0MC4yIEw1MCw1Ni42IFoiIGZpbGw9IiNBMzI0MUIiLz48ZWxsaXBzZSBjeD0iMzciIGN5PSIzMCIgcng9IjQuNSIgcnk9IjMiIGZpbGw9IiNmZmYiIHRyYW5zZm9ybT0icm90YXRlKC0xNSAzNyAzMCkiLz48cG9seWdvbiBwb2ludHM9IjQ2LDM4IDU2LDMzIDUyLDQzIiBmaWxsPSIjZmZmIi8+PHBvbHlnb24gcG9pbnRzPSI2NCwyNiA3MywyMiA3OSwyNiA3MCwzMCIgZmlsbD0iI2ZmZiIvPjxwb2x5Z29uIHBvaW50cz0iNTAsMjIgNTIsMjUgNTUsMjUgNTMsMjcgNTQsMzAgNTAsMjggNDYsMzAgNDcsMjcgNDUsMjUgNDgsMjUiIGZpbGw9IiNmZmYiLz48L2c+PC9zdmc+',
        'fa-video-camera.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCB0cmFuc2Zvcm09InRyYW5zbGF0ZSg0LjgzMyA0MC44MzMpIHNjYWxlKDAuMDE2OTMgLTAuMDE2OTMpIiBkPSJNMTc5MiAxMTg0di0xMDg4cTAgLTQyIC0zOSAtNTlxLTEzIC01IC0yNSAtNXEtMjcgMCAtNDUgMTlsLTQwMyA0MDN2LTE2NnEwIC0xMTkgLTg0LjUgLTIwMy41dC0yMDMuNSAtODQuNWgtNzA0cS0xMTkgMCAtMjAzLjUgODQuNXQtODQuNSAyMDMuNXY3MDRxMCAxMTkgODQuNSAyMDMuNXQyMDMuNSA4NC41aDcwNHExMTkgMCAyMDMuNSAtODQuNXQ4NC41IC0yMDMuNXYtMTY1bDQwMyA0MDJxMTggMTkgNDUgMTlxMTIgMCAyNSAtNQ0KcTM5IC0xNyAzOSAtNTl6IiBmaWxsPSIjZmZmIi8+PC9zdmc+',
        'fa-cogs.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCB0cmFuc2Zvcm09InRyYW5zbGF0ZSg0IDQwLjY2Nykgc2NhbGUoMC4wMTY2NyAtMC4wMTY2NykiIGQ9Ik04OTYgNjQwcTAgMTA2IC03NSAxODF0LTE4MSA3NXQtMTgxIC03NXQtNzUgLTE4MXQ3NSAtMTgxdDE4MSAtNzV0MTgxIDc1dDc1IDE4MXpNMTY2NCAxMjhxMCA1MiAtMzggOTB0LTkwIDM4dC05MCAtMzh0LTM4IC05MHEwIC01MyAzNy41IC05MC41dDkwLjUgLTM3LjV0OTAuNSAzNy41dDM3LjUgOTAuNXpNMTY2NCAxMTUycTAgNTIgLTM4IDkwdC05MCAzOHQtOTAgLTM4dC0zOCAtOTBxMCAtNTMgMzcuNSAtOTAuNXQ5MC41IC0zNy41DQp0OTAuNSAzNy41dDM3LjUgOTAuNXpNMTI4MCA3MzF2LTE4NXEwIC0xMCAtNyAtMTkuNXQtMTYgLTEwLjVsLTE1NSAtMjRxLTExIC0zNSAtMzIgLTc2cTM0IC00OCA5MCAtMTE1cTcgLTExIDcgLTIwcTAgLTEyIC03IC0xOXEtMjMgLTMwIC04Mi41IC04OS41dC03OC41IC01OS41cS0xMSAwIC0yMSA3bC0xMTUgOTBxLTM3IC0xOSAtNzcgLTMxcS0xMSAtMTA4IC0yMyAtMTU1cS03IC0yNCAtMzAgLTI0aC0xODZxLTExIDAgLTIwIDcuNXQtMTAgMTcuNQ0KbC0yMyAxNTNxLTM0IDEwIC03NSAzMWwtMTE4IC04OXEtNyAtNyAtMjAgLTdxLTExIDAgLTIxIDhxLTE0NCAxMzMgLTE0NCAxNjBxMCA5IDcgMTlxMTAgMTQgNDEgNTN0NDcgNjFxLTIzIDQ0IC0zNSA4MmwtMTUyIDI0cS0xMCAxIC0xNyA5LjV0LTcgMTkuNXYxODVxMCAxMCA3IDE5LjV0MTYgMTAuNWwxNTUgMjRxMTEgMzUgMzIgNzZxLTM0IDQ4IC05MCAxMTVxLTcgMTEgLTcgMjBxMCAxMiA3IDIwcTIyIDMwIDgyIDg5dDc5IDU5cTExIDAgMjEgLTcNCmwxMTUgLTkwcTM0IDE4IDc3IDMycTExIDEwOCAyMyAxNTRxNyAyNCAzMCAyNGgxODZxMTEgMCAyMCAtNy41dDEwIC0xNy41bDIzIC0xNTNxMzQgLTEwIDc1IC0zMWwxMTggODlxOCA3IDIwIDdxMTEgMCAyMSAtOHExNDQgLTEzMyAxNDQgLTE2MHEwIC04IC03IC0xOXEtMTIgLTE2IC00MiAtNTR0LTQ1IC02MHEyMyAtNDggMzQgLTgybDE1MiAtMjNxMTAgLTIgMTcgLTEwLjV0NyAtMTkuNXpNMTkyMCAxOTh2LTE0MHEwIC0xNiAtMTQ5IC0zMQ0KcS0xMiAtMjcgLTMwIC01MnE1MSAtMTEzIDUxIC0xMzhxMCAtNCAtNCAtN3EtMTIyIC03MSAtMTI0IC03MXEtOCAwIC00NiA0N3QtNTIgNjhxLTIwIC0yIC0zMCAtMnQtMzAgMnEtMTQgLTIxIC01MiAtNjh0LTQ2IC00N3EtMiAwIC0xMjQgNzFxLTQgMyAtNCA3cTAgMjUgNTEgMTM4cS0xOCAyNSAtMzAgNTJxLTE0OSAxNSAtMTQ5IDMxdjE0MHEwIDE2IDE0OSAzMXExMyAyOSAzMCA1MnEtNTEgMTEzIC01MSAxMzhxMCA0IDQgN3E0IDIgMzUgMjANCnQ1OSAzNHQzMCAxNnE4IDAgNDYgLTQ2LjV0NTIgLTY3LjVxMjAgMiAzMCAydDMwIC0ycTUxIDcxIDkyIDExMmw2IDJxNCAwIDEyNCAtNzBxNCAtMyA0IC03cTAgLTI1IC01MSAtMTM4cTE3IC0yMyAzMCAtNTJxMTQ5IC0xNSAxNDkgLTMxek0xOTIwIDEyMjJ2LTE0MHEwIC0xNiAtMTQ5IC0zMXEtMTIgLTI3IC0zMCAtNTJxNTEgLTExMyA1MSAtMTM4cTAgLTQgLTQgLTdxLTEyMiAtNzEgLTEyNCAtNzFxLTggMCAtNDYgNDd0LTUyIDY4DQpxLTIwIC0yIC0zMCAtMnQtMzAgMnEtMTQgLTIxIC01MiAtNjh0LTQ2IC00N3EtMiAwIC0xMjQgNzFxLTQgMyAtNCA3cTAgMjUgNTEgMTM4cS0xOCAyNSAtMzAgNTJxLTE0OSAxNSAtMTQ5IDMxdjE0MHEwIDE2IDE0OSAzMXExMyAyOSAzMCA1MnEtNTEgMTEzIC01MSAxMzhxMCA0IDQgN3E0IDIgMzUgMjB0NTkgMzR0MzAgMTZxOCAwIDQ2IC00Ni41dDUyIC02Ny41cTIwIDIgMzAgMnQzMCAtMnE1MSA3MSA5MiAxMTJsNiAycTQgMCAxMjQgLTcwDQpxNCAtMyA0IC03cTAgLTI1IC01MSAtMTM4cTE3IC0yMyAzMCAtNTJxMTQ5IC0xNSAxNDkgLTMxeiIgZmlsbD0iI2ZmZiIvPjwvc3ZnPg==',
        'fa-thumbs-up.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCB0cmFuc2Zvcm09InRyYW5zbGF0ZSg1LjkxNyA0MC44MzMpIHNjYWxlKDAuMDE2OTMgLTAuMDE2OTMpIiBkPSJNMjU2IDE5MnEwIDI2IC0xOSA0NXQtNDUgMTlxLTI3IDAgLTQ1LjUgLTE5dC0xOC41IC00NXEwIC0yNyAxOC41IC00NS41dDQ1LjUgLTE4LjVxMjYgMCA0NSAxOC41dDE5IDQ1LjV6TTQxNiA3MDR2LTY0MHEwIC0yNiAtMTkgLTQ1dC00NSAtMTloLTI4OHEtMjYgMCAtNDUgMTl0LTE5IDQ1djY0MHEwIDI2IDE5IDQ1dDQ1IDE5aDI4OHEyNiAwIDQ1IC0xOXQxOSAtNDV6TTE2MDAgNzA0cTAgLTg2IC01NSAtMTQ5cTE1IC00NCAxNSAtNzYNCnEzIC03NiAtNDMgLTEzN3ExNyAtNTYgMCAtMTE3cS0xNSAtNTcgLTU0IC05NHE5IC0xMTIgLTQ5IC0xODFxLTY0IC03NiAtMTk3IC03OGgtMzZoLTc2aC0xN3EtNjYgMCAtMTQ0IDE1LjV0LTEyMS41IDI5dC0xMjAuNSAzOS41cS0xMjMgNDMgLTE1OCA0NHEtMjYgMSAtNDUgMTkuNXQtMTkgNDQuNXY2NDFxMCAyNSAxOCA0My41dDQzIDIwLjVxMjQgMiA3NiA1OXQxMDEgMTIxcTY4IDg3IDEwMSAxMjBxMTggMTggMzEgNDh0MTcuNSA0OC41DQp0MTMuNSA2MC41cTcgMzkgMTIuNSA2MXQxOS41IDUydDM0IDUwcTE5IDE5IDQ1IDE5cTQ2IDAgODIuNSAtMTAuNXQ2MCAtMjZ0NDAgLTQwLjV0MjQgLTQ1dDEyIC01MHQ1IC00NXQwLjUgLTM5cTAgLTM4IC05LjUgLTc2dC0xOSAtNjB0LTI3LjUgLTU2cS0zIC02IC0xMCAtMTh0LTExIC0yMnQtOCAtMjRoMjc3cTc4IDAgMTM1IC01N3Q1NyAtMTM1eiIgZmlsbD0iI2ZmZiIvPjwvc3ZnPg==',
        'fa-thumbs-down.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCB0cmFuc2Zvcm09InRyYW5zbGF0ZSg1LjkxNyA0MC44MzMpIHNjYWxlKDAuMDE2OTMgLTAuMDE2OTMpIiBkPSJNMjU2IDk2MHEwIC0yNiAtMTkgLTQ1dC00NSAtMTlxLTI3IDAgLTQ1LjUgMTl0LTE4LjUgNDVxMCAyNyAxOC41IDQ1LjV0NDUuNSAxOC41cTI2IDAgNDUgLTE4LjV0MTkgLTQ1LjV6TTQxNiA0NDh2NjQwcTAgMjYgLTE5IDQ1dC00NSAxOWgtMjg4cS0yNiAwIC00NSAtMTl0LTE5IC00NXYtNjQwcTAgLTI2IDE5IC00NXQ0NSAtMTloMjg4cTI2IDAgNDUgMTl0MTkgNDV6TTE1NDUgNTk3cTU1IC02MSA1NSAtMTQ5cS0xIC03OCAtNTcuNSAtMTM1DQp0LTEzNC41IC01N2gtMjc3cTQgLTE0IDggLTI0dDExIC0yMnQxMCAtMThxMTggLTM3IDI3IC01N3QxOSAtNTguNXQxMCAtNzYuNXEwIC0yNCAtMC41IC0zOXQtNSAtNDV0LTEyIC01MHQtMjQgLTQ1dC00MCAtNDAuNXQtNjAgLTI2dC04Mi41IC0xMC41cS0yNiAwIC00NSAxOXEtMjAgMjAgLTM0IDUwdC0xOS41IDUydC0xMi41IDYxcS05IDQyIC0xMy41IDYwLjV0LTE3LjUgNDguNXQtMzEgNDhxLTMzIDMzIC0xMDEgMTIwcS00OSA2NCAtMTAxIDEyMQ0KdC03NiA1OXEtMjUgMiAtNDMgMjAuNXQtMTggNDMuNXY2NDFxMCAyNiAxOSA0NC41dDQ1IDE5LjVxMzUgMSAxNTggNDRxNzcgMjYgMTIwLjUgMzkuNXQxMjEuNSAyOXQxNDQgMTUuNWgxN2g3NmgzNnExMzMgLTIgMTk3IC03OHE1OCAtNjkgNDkgLTE4MXEzOSAtMzcgNTQgLTk0cTE3IC02MSAwIC0xMTdxNDYgLTYxIDQzIC0xMzdxMCAtMzIgLTE1IC03NnoiIGZpbGw9IiNmZmYiLz48L3N2Zz4=',
        'fa-inbox.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCB0cmFuc2Zvcm09InRyYW5zbGF0ZSg3IDQwLjgzMykgc2NhbGUoMC4wMTY5MyAtMC4wMTY5MykiIGQ9Ik0xMDIzIDU3NmgzMTZxLTEgMyAtMi41IDguNXQtMi41IDcuNWwtMjEyIDQ5NmgtNzA4bC0yMTIgLTQ5NnEtMSAtMyAtMi41IC04LjV0LTIuNSAtNy41aDMxNmw5NSAtMTkyaDMyMHpNMTUzNiA1NDZ2LTQ4MnEwIC0yNiAtMTkgLTQ1dC00NSAtMTloLTE0MDhxLTI2IDAgLTQ1IDE5dC0xOSA0NXY0ODJxMCA2MiAyNSAxMjNsMjM4IDU1MnExMCAyNSAzNi41IDQydDUyLjUgMTdoODMycTI2IDAgNTIuNSAtMTd0MzYuNSAtNDJsMjM4IC01NTINCnEyNSAtNjEgMjUgLTEyM3oiIGZpbGw9IiNmZmYiLz48L3N2Zz4=',
        'fa-shopping-basket.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCB0cmFuc2Zvcm09InRyYW5zbGF0ZSg0IDQwKSBzY2FsZSgwLjAxNTYzIC0wLjAxNTYzKSIgZD0iTTE5MjAgNzY4cTUzIDAgOTAuNSAtMzcuNXQzNy41IC05MC41dC0zNy41IC05MC41dC05MC41IC0zNy41aC0xNWwtMTE1IC02NjJxLTggLTQ2IC00NCAtNzZ0LTgyIC0zMGgtMTI4MHEtNDYgMCAtODIgMzB0LTQ0IDc2bC0xMTUgNjYyaC0xNXEtNTMgMCAtOTAuNSAzNy41dC0zNy41IDkwLjV0MzcuNSA5MC41dDkwLjUgMzcuNWgxNzkyek00ODUgLTMycTI2IDIgNDMuNSAyMi41dDE1LjUgNDYuNWwtMzIgNDE2cS0yIDI2IC0yMi41IDQzLjUNCnQtNDYuNSAxNS41dC00My41IC0yMi41dC0xNS41IC00Ni41bDMyIC00MTZxMiAtMjUgMjAuNSAtNDJ0NDMuNSAtMTdoNXpNODk2IDMydjQxNnEwIDI2IC0xOSA0NXQtNDUgMTl0LTQ1IC0xOXQtMTkgLTQ1di00MTZxMCAtMjYgMTkgLTQ1dDQ1IC0xOXQ0NSAxOXQxOSA0NXpNMTI4MCAzMnY0MTZxMCAyNiAtMTkgNDV0LTQ1IDE5dC00NSAtMTl0LTE5IC00NXYtNDE2cTAgLTI2IDE5IC00NXQ0NSAtMTl0NDUgMTl0MTkgNDV6TTE2MzIgMjdsMzIgNDE2DQpxMiAyNiAtMTUuNSA0Ni41dC00My41IDIyLjV0LTQ2LjUgLTE1LjV0LTIyLjUgLTQzLjVsLTMyIC00MTZxLTIgLTI2IDE1LjUgLTQ2LjV0NDMuNSAtMjIuNWg1cTI1IDAgNDMuNSAxN3QyMC41IDQyek00NzYgMTI0NGwtOTMgLTQxMmgtMTMybDEwMSA0NDFxMTkgODggODkgMTQzLjV0MTYwIDU1LjVoMTY3cTAgMjYgMTkgNDV0NDUgMTloMzg0cTI2IDAgNDUgLTE5dDE5IC00NWgxNjdxOTAgMCAxNjAgLTU1LjV0ODkgLTE0My41bDEwMSAtNDQxDQpoLTEzMmwtOTMgNDEycS0xMSA0NCAtNDUuNSA3MnQtNzkuNSAyOGgtMTY3cTAgLTI2IC0xOSAtNDV0LTQ1IC0xOWgtMzg0cS0yNiAwIC00NSAxOXQtMTkgNDVoLTE2N3EtNDUgMCAtNzkuNSAtMjh0LTQ1LjUgLTcyeiIgZmlsbD0iI2ZmZiIvPjwvc3ZnPg==',
        'fa-info.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxNC41ODMgNDAuODMzKSBzY2FsZSgwLjAxNjkzIC0wLjAxNjkzKSIgZD0iTTY0MCAxOTJ2LTEyOHEwIC0yNiAtMTkgLTQ1dC00NSAtMTloLTUxMnEtMjYgMCAtNDUgMTl0LTE5IDQ1djEyOHEwIDI2IDE5IDQ1dDQ1IDE5aDY0djM4NGgtNjRxLTI2IDAgLTQ1IDE5dC0xOSA0NXYxMjhxMCAyNiAxOSA0NXQ0NSAxOWgzODRxMjYgMCA0NSAtMTl0MTkgLTQ1di01NzZoNjRxMjYgMCA0NSAtMTl0MTkgLTQ1ek01MTIgMTM0NHYtMTkycTAgLTI2IC0xOSAtNDV0LTQ1IC0xOWgtMjU2cS0yNiAwIC00NSAxOXQtMTkgNDV2MTkyDQpxMCAyNiAxOSA0NXQ0NSAxOWgyNTZxMjYgMCA0NSAtMTl0MTkgLTQ1eiIgZmlsbD0iI2ZmZiIvPjwvc3ZnPg==',
        'fa-paper-plane.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCB0cmFuc2Zvcm09InRyYW5zbGF0ZSg0LjgzMyA0MC44MzMpIHNjYWxlKDAuMDE2OTMgLTAuMDE2OTMpIiBkPSJNMTc2NCAxNTI1cTMzIC0yNCAyNyAtNjRsLTI1NiAtMTUzNnEtNSAtMjkgLTMyIC00NXEtMTQgLTggLTMxIC04cS0xMSAwIC0yNCA1bC00NTMgMTg1bC0yNDIgLTI5NXEtMTggLTIzIC00OSAtMjNxLTEzIDAgLTIyIDRxLTE5IDcgLTMwLjUgMjMuNXQtMTEuNSAzNi41djM0OWw4NjQgMTA1OWwtMTA2OSAtOTI1bC0zOTUgMTYycS0zNyAxNCAtNDAgNTVxLTIgNDAgMzIgNTlsMTY2NCA5NjBxMTUgOSAzMiA5cTIwIDAgMzYgLTExeiIgZmlsbD0iI2ZmZiIvPjwvc3ZnPg==',

        'ff-logo.svg': 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI5MCIgaGVpZ2h0PSIxMzUiIHZlcnNpb249IjEuMSIgdmlld0JveD0iMCAwIDkwIDEzNSI+PHNjcmlwdCB4bWxucz0iIi8+CiA8ZyB0cmFuc2Zvcm09Im1hdHJpeCgxLjAwNzggMCAwIDEuMDA3OCAtNjcuMDA3IC02NS45MTQpIj4KICA8cGF0aCBkPSJtNzcuNzcgOTIuN2MtMy40OTcgMC02LjMxMSAyLjgxNi02LjMxMSA2LjMxMy0wLjAwNTIgMTEuNTUtMC4wMTMxNiAyMy4xMS0wLjAxNDk5IDM0LjY2IDcuNSAwLjA0NDQgMTUuMDEgMC4yMTcgMjIuNDktMC4zMTgzIDEwLjQzLTAuOTUxMSAxOS42MS02LjU1MiAyOS4yMi0xMC4yMyA4Ljc0Mi0zLjY5NyAxOC4xMy01Ljk0MSAyNy42Ni01Ljc0MWwtMWUtMyAtMTguMzhjNGUtMyAtMy40OTgtMi44MTUtNi4zMTMtNi4zMTEtNi4zMTN6bTczLjA1IDM3LjE5Yy0xLjA1NSAwLjAxNjktMi4xMTEgMC4wNDU3LTMuMTY2IDAuMDg4OS0xMS42NC0wLjA0NDgtMjEuOTYgNS45NzQtMzIuNDYgMTAuMTkgOC4xMTUgMy4yODMgMTUuOTUgNy40NTQgMjQuNTUgOS4zODkgMy42NzUgMC41NTc2IDcuMzcyIDAuODI5MiAxMS4wOCAwLjkwODV6bS03MS4xMyAxNi41N2MtMi43NDcgNmUtMyAtNS40OTQgMC4wMzQ2LTguMjM5IDAuMDQ4NiAwLjAwMjQgNi40MTYgMC4wMDcyIDEyLjgzIDAuMDE3NTcgMTkuMjUgMC4wMDM3IDMuNDk4IDIuODE1IDYuMzEzIDYuMzExIDYuMzEzaDY2LjczYzMuNDk3IDAgNi4zMTEtMi44MTYgNi4zMTEtNi4zMTN2LTIuNzc4Yy04LjIwMy0wLjA1MzctMTYuNC0xLjMwNC0yNC4wNC00LjM3NC0xMS44Mi00LjEyNC0yMi44NS0xMS40NS0zNS42OC0xMS45NC0zLjc5OC0wLjE3OTQtNy42MDItMC4yMTQ3LTExLjQxLTAuMjA2MnoiIGZpbGw9IiNmZmYiLz4KIDwvZz4KPHNjcmlwdCB4bWxucz0iIi8+PC9zdmc+',
        'ff-logo-red.svg': 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI5MCIgaGVpZ2h0PSIxMzUiIHZlcnNpb249IjEuMSIgdmlld0JveD0iMCAwIDkwIDEzNSI+CiA8ZyB0cmFuc2Zvcm09Im1hdHJpeCgxLjAwNzggMCAwIDEuMDA3OCAtNjcuMDA3IC02NS45MTQpIj4KICA8cGF0aCBkPSJtNzcuNzcgOTIuN2MtMy40OTcgMC02LjMxMSAyLjgxNi02LjMxMSA2LjMxMy0wLjAwNTIgMTEuNTUtMC4wMTMxNiAyMy4xMS0wLjAxNDk5IDM0LjY2IDcuNSAwLjA0NDQgMTUuMDEgMC4yMTcgMjIuNDktMC4zMTgzIDEwLjQzLTAuOTUxMSAxOS42MS02LjU1MiAyOS4yMi0xMC4yMyA4Ljc0Mi0zLjY5NyAxOC4xMy01Ljk0MSAyNy42Ni01Ljc0MWwtMWUtMyAtMTguMzhjNGUtMyAtMy40OTgtMi44MTUtNi4zMTMtNi4zMTEtNi4zMTN6bTczLjA1IDM3LjE5Yy0xLjA1NSAwLjAxNjktMi4xMTEgMC4wNDU3LTMuMTY2IDAuMDg4OS0xMS42NC0wLjA0NDgtMjEuOTYgNS45NzQtMzIuNDYgMTAuMTkgOC4xMTUgMy4yODMgMTUuOTUgNy40NTQgMjQuNTUgOS4zODkgMy42NzUgMC41NTc2IDcuMzcyIDAuODI5MiAxMS4wOCAwLjkwODV6bS03MS4xMyAxNi41N2MtMi43NDcgNmUtMyAtNS40OTQgMC4wMzQ2LTguMjM5IDAuMDQ4NiAwLjAwMjQgNi40MTYgMC4wMDcyIDEyLjgzIDAuMDE3NTcgMTkuMjUgMC4wMDM3IDMuNDk4IDIuODE1IDYuMzEzIDYuMzExIDYuMzEzaDY2LjczYzMuNDk3IDAgNi4zMTEtMi44MTYgNi4zMTEtNi4zMTN2LTIuNzc4Yy04LjIwMy0wLjA1MzctMTYuNC0xLjMwNC0yNC4wNC00LjM3NC0xMS44Mi00LjEyNC0yMi44NS0xMS40NS0zNS42OC0xMS45NC0zLjc5OC0wLjE3OTQtNy42MDItMC4yMTQ3LTExLjQxLTAuMjA2MnoiIGZpbGw9IiNEQTNEMEIiLz4KIDwvZz4KPHNjcmlwdCB4bWxucz0iIi8+PC9zdmc+',
        'schema-validator.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA0MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bWFzayBpZD0iY3V0IiBtYXNrVW5pdHM9InVzZXJTcGFjZU9uVXNlIiB4PSIwIiB5PSIwIiB3aWR0aD0iNDAiIGhlaWdodD0iNjAiPjxyZWN0IHdpZHRoPSI0MCIgaGVpZ2h0PSI2MCIgZmlsbD0iI2ZmZiIvPjxnIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cGF0aCBkPSJNMTQgMTcuNTAwYy0yLjUwMCAwLTMgMS0zIDN2NWMwIDItMSAzLjUwMC0zIDQuNTAwIDIgMSAzIDIuNTAwIDMgNC41MDB2NWMwIDIgLjUgMyAzIDMiIHN0cm9rZS13aWR0aD0iMi44MDAiLz48cGF0aCBkPSJNMjYgMTcuNTAwYzIuNTAwIDAgMyAxIDMgM3Y1YzAgMiAxIDMuNTAwIDMgNC41MDAtMiAxLTMgMi41MDAtMyA0LjUwMHY1YzAgMi0uNSAzLTMgMyIgc3Ryb2tlLXdpZHRoPSIyLjgwMCIvPjxwYXRoIGQ9Ik0xNS41MDAgMzFsMy41MDAgNCA2LTgiIHN0cm9rZS13aWR0aD0iMy4yMDAiLz48L2c+PC9tYXNrPjwvZGVmcz48cGF0aCBkPSJNMjYuMDAxIDcuMDM0bC0yMiAuMDQzdjQ1Ljk1OGgzMnYtMzZ6IiBmaWxsPSIjZmZmIiBtYXNrPSJ1cmwoI2N1dCkiLz48L3N2Zz4K',
        'fa-database.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCB0cmFuc2Zvcm09InRyYW5zbGF0ZSg3LjE5NyA0MC42NjcpIHNjYWxlKDAuMDE2NjcgLTAuMDE2NjcpIiBkPSJNNzY4IDc2OHEyMzcgMCA0NDMgNDN0MzI1IDEyN3YtMTcwcTAgLTY5IC0xMDMgLTEyOHQtMjgwIC05My41dC0zODUgLTM0LjV0LTM4NSAzNC41dC0yODAgOTMuNXQtMTAzIDEyOHYxNzBxMTE5IC04NCAzMjUgLTEyN3Q0NDMgLTQzek03NjggMHEyMzcgMCA0NDMgNDN0MzI1IDEyN3YtMTcwcTAgLTY5IC0xMDMgLTEyOHQtMjgwIC05My41dC0zODUgLTM0LjV0LTM4NSAzNC41dC0yODAgOTMuNXQtMTAzIDEyOHYxNzBxMTE5IC04NCAzMjUgLTEyNyB0NDQzIC00M3pNNzY4IDM4NHEyMzcgMCA0NDMgNDN0MzI1IDEyN3YtMTcwcTAgLTY5IC0xMDMgLTEyOHQtMjgwIC05My41dC0zODUgLTM0LjV0LTM4NSAzNC41dC0yODAgOTMuNXQtMTAzIDEyOHYxNzBxMTE5IC04NCAzMjUgLTEyN3Q0NDMgLTQzek03NjggMTUzNnEyMDggMCAzODUgLTM0LjV0MjgwIC05My41dDEwMyAtMTI4di0xMjhxMCAtNjkgLTEwMyAtMTI4dC0yODAgLTkzLjV0LTM4NSAtMzQuNXQtMzg1IDM0LjV0LTI4MCA5My41IHQtMTAzIDEyOHYxMjhxMCA2OSAxMDMgMTI4dDI4MCA5My41dDM4NSAzNC41eiIgZmlsbD0iI2ZmZiIvPjwvc3ZnPg==',
        'fa-search.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCB0cmFuc2Zvcm09InRyYW5zbGF0ZSg2LjEzMSA0MC42NjcpIHNjYWxlKDAuMDE2NjcgLTAuMDE2NjcpIiBkPSJNMTE1MiA3MDRxMCAxODUgLTEzMS41IDMxNi41dC0zMTYuNSAxMzEuNXQtMzE2LjUgLTEzMS41dC0xMzEuNSAtMzE2LjV0MTMxLjUgLTMxNi41dDMxNi41IC0xMzEuNXQzMTYuNSAxMzEuNXQxMzEuNSAzMTYuNXpNMTY2NCAtMTI4cTAgLTUyIC0zOCAtOTB0LTkwIC0zOHEtNTQgMCAtOTAgMzhsLTM0MyAzNDJxLTE3OSAtMTI0IC0zOTkgLTEyNHEtMTQzIDAgLTI3My41IDU1LjV0LTIyNSAxNTB0LTE1MCAyMjV0LTU1LjUgMjczLjUgdDU1LjUgMjczLjV0MTUwIDIyNXQyMjUgMTUwdDI3My41IDU1LjV0MjczLjUgLTU1LjV0MjI1IC0xNTB0MTUwIC0yMjV0NTUuNSAtMjczLjVxMCAtMjIwIC0xMjQgLTM5OWwzNDMgLTM0M3EzNyAtMzcgMzcgLTkweiIgZmlsbD0iI2ZmZiIvPjwvc3ZnPg==',
        'fa-exchange.svg': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCB0cmFuc2Zvcm09InRyYW5zbGF0ZSg1LjA2NCA0MC42NjcpIHNjYWxlKDAuMDE2NjcgLTAuMDE2NjcpIiBkPSJNMTc5MiAzNTJ2LTE5MnEwIC0xMyAtOS41IC0yMi41dC0yMi41IC05LjVoLTEzNzZ2LTE5MnEwIC0xMyAtOS41IC0yMi41dC0yMi41IC05LjVxLTEyIDAgLTI0IDEwbC0zMTkgMzIwcS05IDkgLTkgMjJxMCAxNCA5IDIzbDMyMCAzMjBxOSA5IDIzIDlxMTMgMCAyMi41IC05LjV0OS41IC0yMi41di0xOTJoMTM3NnExMyAwIDIyLjUgLTkuNXQ5LjUgLTIyLjV6TTE3OTIgODk2cTAgLTE0IC05IC0yM2wtMzIwIC0zMjBxLTkgLTkgLTIzIC05IHEtMTMgMCAtMjIuNSA5LjV0LTkuNSAyMi41djE5MmgtMTM3NnEtMTMgMCAtMjIuNSA5LjV0LTkuNSAyMi41djE5MnEwIDEzIDkuNSAyMi41dDIyLjUgOS41aDEzNzZ2MTkycTAgMTQgOSAyM3QyMyA5cTEyIDAgMjQgLTEwbDMxOSAtMzE5cTkgLTkgOSAtMjN6IiBmaWxsPSIjZmZmIi8+PC9zdmc+',

        'advanced-ai-node.svg': 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgLTk2MCA5NjAgOTYwIiB3aWR0aD0iMjAiPgogICAgPHBhdGggZmlsbD0id2hpdGUiIGQ9Im0xNzYtMTIwLTU2LTU2IDMwMS0zMDItMTgxLTQ1IDE5OC0xMjMtMTctMjM0IDE3OSAxNTEgMjE2LTg4LTg3IDIxNyAxNTEgMTc4LTIzNC0xNi0xMjQgMTk4LTQ1LTE4MS0zMDEgMzAxWm0yNC01MjAtODAtODAgODAtODAgODAgODAtODAgODBabTM1NSAxOTcgNDgtNzkgOTMgNy02MC03MSAzNS04Ni04NiAzNS03MS01OSA3IDkyLTc5IDQ5IDkwIDIyIDIzIDkwWm0xNjUgMzIzLTgwLTgwIDgwLTgwIDgwIDgwLTgwIDgwWk01NjktNTcwWiIvPgo8c2NyaXB0IHhtbG5zPSIiLz48L3N2Zz4=',
        'classification-node.svg': 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgLTk2MCA5NjAgOTYwIiB3aWR0aD0iMjAiPgogICAgPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0yMTYtNzkydjYyNC02MjQgMTY4LTE2OFptMCA2OTZxLTI5LjcgMC01MC44NS0yMS4xNVExNDQtMTM4LjMgMTQ0LTE2OHYtNjI0cTAtMjkuNyAyMS4xNS01MC44NVExODYuMy04NjQgMjE2LTg2NGgzMTJsMTkyIDE5MnYxNDlxLTE4LTQtMzYtNXQtMzYgMXYtOTdINDgwdi0xNjhIMjE2djYyNGgyNDhxMTIgMjEgMjggMzkuNVQ1MjgtOTZIMjE2Wm00NTUuNzctOTZRNzEyLTE5MiA3NDAtMjE5Ljc3cTI4LTI3Ljc4IDI4LTY4UTc2OC0zMjggNzQwLjE2LTM1NnEtMjcuODQtMjgtNjguMTYtMjgtMzIgMC02NCAyNHQtMzIgNzJxMCA0MC4zMiAyNy43NyA2OC4xNiAyNy43OCAyNy44NCA2OCAyNy44NFpNODYxLTQ4bC05OC05OXEtMjAgMTMtNDMuMDMgMjB0LTQ3LjQ3IDdRNjAyLTEyMCA1NTMtMTY5dC00OS0xMTlxMC03MCA0OS0xMTl0MTE5LTQ5cTcwIDAgMTE5IDQ5dDQ5IDExOXEwIDI0LjYxLTcgNDcuODFRODI2LTIxNyA4MTMtMTk3bDk5IDk4LTUxIDUxWiIvPgo8c2NyaXB0IHhtbG5zPSIiLz48L3N2Zz4=',
        'depth-estimation-node.svg': 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgLTk2MCA5NjAgOTYwIiB3aWR0aD0iMjAiPgogICAgPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik00ODAtMTE4IDEyMC0zOThsNjYtNTAgMjk0IDIyOCAyOTQtMjI4IDY2IDUwLTM2MCAyODBabTAtMjAyTDEyMC02MDBsMzYwLTI4MCAzNjAgMjgwLTM2MCAyODBabTAtMjgwWm0wIDE3OCAyMzAtMTc4LTIzMC0xNzgtMjMwIDE3OCAyMzAgMTc4WiIvPgo8c2NyaXB0IHhtbG5zPSIiLz48L3N2Zz4=',
        'object-detection-node.svg': 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIGhlaWdodD0iMjRweCIgdmlld0JveD0iMCAtOTYwIDk2MCA5NjAiIHdpZHRoPSIyNHB4Ij4KICAgIDxwYXRoIGZpbGw9IndoaXRlIiBkPSJtMjYwLTUyMCAyMjAtMzYwIDIyMCAzNjBIMjYwWk03MDAtODBxLTc1IDAtMTI3LjUtNTIuNVQ1MjAtMjYwcTAtNzUgNTIuNS0xMjcuNVQ3MDAtNDQwcTc1IDAgMTI3LjUgNTIuNVQ4ODAtMjYwcTAgNzUtNTIuNSAxMjcuNVQ3MDAtODBabS01ODAtMjB2LTMyMGgzMjB2MzIwSDEyMFptNTgwLTYwcTQyIDAgNzEtMjl0MjktNzFxMC00Mi0yOS03MXQtNzEtMjlxLTQyIDAtNzEgMjl0LTI5IDcxcTAgNDIgMjkgNzF0NzEgMjlabS01MDAtMjBoMTYwdi0xNjBIMjAwdjE2MFptMjAyLTQyMGgxNTZsLTc4LTEyNi03OCAxMjZabTc4IDBaTTM2MC0zNDBabTM0MCA4MFoiLz4KPHNjcmlwdCB4bWxucz0iIi8+PC9zdmc+',

        'victronenergy.svg': 'data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0idXRmLTgiPz4KPCEtLSBHZW5lcmF0b3I6IEFkb2JlIElsbHVzdHJhdG9yIDIzLjAuMSwgU1ZHIEV4cG9ydCBQbHVnLUluIC4gU1ZHIFZlcnNpb246IDYuMDAgQnVpbGQgMCkgIC0tPgo8c3ZnIHZlcnNpb249IjEuMSIgaWQ9IkxheWVyXzEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiIHg9IjBweCIgeT0iMHB4IgoJIHZpZXdCb3g9IjAgMCA5Mi43IDYyLjIiIHN0eWxlPSJlbmFibGUtYmFja2dyb3VuZDpuZXcgMCAwIDkyLjcgNjIuMjsiIHhtbDpzcGFjZT0icHJlc2VydmUiPgo8c3R5bGUgdHlwZT0idGV4dC9jc3MiPgoJLnN0MHtmaWxsOiNGRkZGRkY7fQo8L3N0eWxlPgo8dGl0bGU+di1zeW1ib2w8L3RpdGxlPgo8cGF0aCBjbGFzcz0ic3QwIiBkPSJNMjMuOSw3LjdjLTMuNC0xLjEtNy4xLTAuMy05LjgsMi4xYzAsMC01LjksNC03LDIwLjZjMCwwLTAuMywyLjgsMi4xLDMuMmMwLDAsMi41LDAuNSwyLjgtMS42czAuMy0xMi42LDQuOS0xOAoJYzAuNC0wLjUsMS0xLDEuNy0xLjJjMS0wLjcsMS44LTEuNywyLjUtMi43QzIxLjgsOSwyMi44LDguMiwyMy45LDcuNyIvPgo8cGF0aCBjbGFzcz0ic3QwIiBkPSJNMzIuNyw3LjNjMCwwLTQuNC0xLjQtOSwyLjJjMCwwLTUuNSwzLjQtNi45LDE2LjljLTAuMiwxLjctMC4zLDMuMy0wLjIsNWMwLjEsMS4yLDEuMSwyLDIuMiwyLjEKCWMwLDAsMi41LDAuMiwyLjYtMi4xbDAuMi0zLjJjMCwwLDAuNC05LDQtMTMuNWwwLjksMC43QzI3LjcsMTIsMjkuOSw5LjIsMzIuNyw3LjNMMzIuNyw3LjN6Ii8+CjxwYXRoIGNsYXNzPSJzdDAiIGQ9Ik00MS42LDcuM2MtMy43LTAuNy03LjQsMC41LTEwLDMuMmMwLDAtNC4yLDMuNy01LjQsMTNjMCwwLTAuNSw1LTAuNiw3LjRjMCwxLjMsMC45LDIuNCwyLjIsMi42CgljMS4zLDAuMSwyLjQtMC45LDIuNS0yLjJjMC0wLjEsMC0wLjEsMC0wLjJjMCwwLDAuMi0xMS4zLDQuNC0xNi41bDEsMC42QzM1LjYsMTUuMywzNy40LDEwLjEsNDEuNiw3LjNMNDEuNiw3LjN6Ii8+CjxwYXRoIGNsYXNzPSJzdDAiIGQ9Ik00OC4yLDcuMWMtMy45LDAuMS03LjQsMi4zLTkuMyw1LjdjMCwwLTQsNS44LTQsMTcuNmMwLDAtMC4yLDIuOCwyLDMuMWMxLjQsMC4xLDIuNi0xLDIuNi0yLjQKCWMwLTAuMSwwLTAuMywwLTAuNGMwLDAsMC4xLTExLjcsNC42LTE2LjRjMCwwLDQsNC43LDQuMywxNS45YzAsMCwwLjEsNy43LDEuNiwxMS45YzAuOS0zLjcsMS40LTcuNSwxLjUtMTEuM2MwLTAuOCwwLjMtMS41LDAuOS0yCgljMCwwLDAuNy0wLjMsMC41LTEuNWMwLDAtMS05LjctNC4yLTE1LjNjMCwwLDYuOS0wLjUsOC4yLDEzLjNjMCwxLjIsMC40LDIuMywxLjEsMy4zYzAuNiwwLjUsMC45LDEuMiwwLjksMmMwLjEsMi44LDAsNS41LTAuNCw4LjIKCWMtMC4xLDEuMSwwLjEsMi4zLDAuNSwzLjNjMS0zLDEuNC02LjIsMS4zLTkuM2MwLDAtMC4yLTMuNywxLjYtNWMwLDAtMC4xLTEwLjUtNC4zLTE2LjJDNTUuNCw4LjcsNTEuOSw3LjEsNDguMiw3LjFMNDguMiw3LjF6Ii8+CjxwYXRoIGNsYXNzPSJzdDAiIGQ9Ik02OC44LDU0LjRjMy40LDEuMSw3LjEsMC4zLDkuOC0yLjFjMCwwLDUuOS00LDctMjAuNmMwLDAsMC4zLTIuOC0yLjEtMy4yYzAsMC0yLjUtMC41LTIuOCwxLjYKCXMtMC4zLDEyLjYtNC45LDE4Yy0wLjQsMC41LTEsMS0xLjcsMS4yYy0xLDAuNy0xLjgsMS43LTIuNSwyLjdDNzAuOCw1My4xLDY5LjksNTMuOCw2OC44LDU0LjQiLz4KPHBhdGggY2xhc3M9InN0MCIgZD0iTTU5LjksNTQuOGMwLDAsNC40LDEuNCw5LTIuMmMwLDAsNS41LTMuNCw2LjktMTYuOWMwLjItMS43LDAuMy0zLjMsMC4yLTVjLTAuMS0xLjItMS4xLTIuMS0yLjItMi4xCgljMCwwLTIuNS0wLjItMi42LDIuMWwtMC4yLDMuMmMwLDAtMC40LDktNCwxMy41TDY2LDQ2LjhDNjQuOSw1MCw2Mi44LDUyLjksNTkuOSw1NC44TDU5LjksNTQuOHoiLz4KPHBhdGggY2xhc3M9InN0MCIgZD0iTTUxLjEsNTQuOGMzLjcsMC43LDcuNC0wLjUsMTAtMy4yYzAsMCw0LjItMy43LDUuNC0xM2MwLDAsMC41LTUsMC42LTcuNGMwLTEuMy0wLjktMi40LTIuMi0yLjYKCWMtMS4zLTAuMS0yLjQsMC45LTIuNSwyLjJjMCwwLjEsMCwwLjEsMCwwLjJjMCwwLTAuMSwxMS4zLTQuNCwxNi41bC0xLTAuNkM1Ny4xLDQ2LjcsNTUuMyw1Miw1MS4xLDU0LjhMNTEuMSw1NC44eiIvPgo8cGF0aCBjbGFzcz0ic3QwIiBkPSJNNDQuNCw1NWMzLjktMC4xLDcuNC0yLjMsOS4zLTUuN2MwLDAsNC01LjgsNC0xNy42YzAsMCwwLjItMi44LTItMy4xYy0xLjQtMC4xLTIuNiwxLTIuNiwyLjQKCWMwLDAuMSwwLDAuMywwLDAuNGMwLDAtMC4xLDExLjctNC42LDE2LjRjMCwwLTQtNC43LTQuMy0xNS45YzAsMC0wLjEtNy43LTEuNi0xMS45Yy0wLjksMy43LTEuNCw3LjUtMS41LDExLjNjMCwwLjgtMC4zLDEuNS0wLjksMgoJYzAsMC0wLjcsMC4zLTAuNSwxLjVjMCwwLDEsOS43LDQuMiwxNS4zYzAsMC02LjksMC41LTguMi0xMy4zYzAtMS4yLTAuNC0yLjMtMS4xLTMuM2MtMC42LTAuNS0wLjktMS4yLTAuOS0yCgljLTAuMS0yLjgsMC01LjUsMC40LTguMmMwLTEuMS0wLjEtMi4zLTAuNS0zLjNjLTEsMy0xLjQsNi4yLTEuMiw5LjNjMCwwLDAuMiwzLjctMS42LDVjMCwwLDAuMiwxMC41LDQuMywxNi4yCglDMzcuMiw1My40LDQwLjcsNTUsNDQuNCw1NUw0NC40LDU1eiIvPgo8L3N2Zz4K'
    }
    const toolbarImages = {
        zoomReset: 'data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0idXRmLTgiPz4KPCEtLSBMaWNlbnNlOiBQRC4gTWFkZSBieSBtb25vLWNvbXBhbnk6IGh0dHBzOi8vZ2l0aHViLmNvbS9tb25vLWNvbXBhbnkvbW9uby1pY29ucyAtLT4KPHN2ZyB3aWR0aD0iODAwcHgiIGhlaWdodD0iODAwcHgiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTAgNGE2IDYgMCAxIDAgMCAxMiA2IDYgMCAwIDAgMC0xMnptLTggNmE4IDggMCAxIDEgMTQuMzIgNC45MDZsNS4zODcgNS4zODdhMSAxIDAgMCAxLTEuNDE0IDEuNDE0bC01LjM4Ny01LjM4N0E4IDggMCAwIDEgMiAxMHoiIGZpbGw9IiMwRDBEMEQiLz48L3N2Zz4=',
        zoomIn: 'data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0idXRmLTgiPz4KPCEtLSBMaWNlbnNlOiBQRC4gTWFkZSBieSBtb25vLWNvbXBhbnk6IGh0dHBzOi8vZ2l0aHViLmNvbS9tb25vLWNvbXBhbnkvbW9uby1pY29ucyAtLT4KPHN2ZyB3aWR0aD0iODAwcHgiIGhlaWdodD0iODAwcHgiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTAgNGE2IDYgMCAxIDAgMCAxMiA2IDYgMCAwIDAgMC0xMnptLTggNmE4IDggMCAxIDEgMTQuMzIgNC45MDZsNS4zODcgNS4zODdhMSAxIDAgMCAxLTEuNDE0IDEuNDE0bC01LjM4Ny01LjM4N0E4IDggMCAwIDEgMiAxMHptOC0zYTEgMSAwIDAgMSAxIDF2MWgxYTEgMSAwIDEgMSAwIDJoLTF2MWExIDEgMCAxIDEtMiAwdi0xSDhhMSAxIDAgMSAxIDAtMmgxVjhhMSAxIDAgMCAxIDEtMXoiIGZpbGw9IiMwRDBEMEQiLz48L3N2Zz4=',
        zoomOut: 'data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0idXRmLTgiPz4KPCEtLSBMaWNlbnNlOiBQRC4gTWFkZSBieSBtb25vLWNvbXBhbnk6IGh0dHBzOi8vZ2l0aHViLmNvbS9tb25vLWNvbXBhbnkvbW9uby1pY29ucyAtLT4KPHN2ZyB3aWR0aD0iODAwcHgiIGhlaWdodD0iODAwcHgiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTAgNGE2IDYgMCAxIDAgMCAxMiA2IDYgMCAwIDAgMC0xMnptLTggNmE4IDggMCAxIDEgMTQuMzIgNC45MDZsNS4zODcgNS4zODdhMSAxIDAgMCAxLTEuNDE0IDEuNDE0bC01LjM4Ny01LjM4N0E4IDggMCAwIDEgMiAxMHptNSAwYTEgMSAwIDAgMSAxLTFoNGExIDEgMCAxIDEgMCAySDhhMSAxIDAgMCAxLTEtMXoiIGZpbGw9IiMwRDBEMEQiLz48L3N2Zz4=',
        copyFlow: 'data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0idXRmLTgiPz4KPCEtLSBMaWNlbnNlOiBQRC4gTWFkZSBieSBtb25vLWNvbXBhbnk6IGh0dHBzOi8vZ2l0aHViLmNvbS9tb25vLWNvbXBhbnkvbW9uby1pY29ucyAtLT4KPHN2ZyB3aWR0aD0iODAwcHgiIGhlaWdodD0iODAwcHgiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNOCAzYTEgMSAwIDAgMSAxLTFoNmExIDEgMCAwIDEgMSAxaDJhMiAyIDAgMCAxIDIgMnYxNWEyIDIgMCAwIDEtMiAySDZhMiAyIDAgMCAxLTItMlY1YTIgMiAwIDAgMSAyLTJoMnptMCAySDZ2MTVoMTJWNWgtMnYxYTEgMSAwIDAgMS0xIDFIOWExIDEgMCAwIDEtMS0xVjV6bTYtMWgtNHYxaDRWNHoiIGZpbGw9IiMwRDBEMEQiLz48L3N2Zz4=',
        downloadFlow: 'data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0idXRmLTgiPz4KPCEtLSBMaWNlbnNlOiBQRC4gTWFkZSBieSBtb25vLWNvbXBhbnk6IGh0dHBzOi8vZ2l0aHViLmNvbS9tb25vLWNvbXBhbnkvbW9uby1pY29ucyAtLT4KPHN2ZyB3aWR0aD0iODAwcHgiIGhlaWdodD0iODAwcHgiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTIgMmExIDEgMCAwIDEgMSAxdjEwLjU4NmwyLjI5My0yLjI5M2ExIDEgMCAwIDEgMS40MTQgMS40MTRsLTQgNGExIDEgMCAwIDEtMS40MTQgMGwtNC00YTEgMSAwIDEgMSAxLjQxNC0xLjQxNEwxMSAxMy41ODZWM2ExIDEgMCAwIDEgMS0xek01IDE3YTEgMSAwIDAgMSAxIDF2MmgxMnYtMmExIDEgMCAxIDEgMiAwdjJhMiAyIDAgMCAxLTIgMkg2YTIgMiAwIDAgMS0yLTJ2LTJhMSAxIDAgMCAxIDEtMXoiIGZpbGw9IiMwRDBEMEQiLz48L3N2Zz4=',
        viewSource: 'data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0idXRmLTgiPz4KPCEtLSBMaWNlbnNlOiBNSVQuIE1hZGUgYnkgaGFsZm1hZ2U6IGh0dHBzOi8vZ2l0aHViLmNvbS9oYWxmbWFnZS9tYWplc3RpY29ucyAtLT4KPHN2ZyB3aWR0aD0iODAwcHgiIGhlaWdodD0iODAwcHgiIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIiBmaWxsPSJub25lIj48cGF0aCBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLXdpZHRoPSIyIiBkPSJNOS41IDVIOWEyIDIgMCAwIDAtMiAydjJjMCAxLS42IDMtMyAzIDEgMCAzIC42IDMgM3YyYTIgMiAwIDAgMCAyIDJoLjVtNS0xNGguNWEyIDIgMCAwIDEgMiAydjJjMCAxIC42IDMgMyAzLTEgMC0zIC42LTMgM3YyYTIgMiAwIDAgMS0yIDJoLS41Ii8+PC9zdmc+'
    }
    const colorByType = {
        base64: _hshClr('#DEBD5C'),
        batch: _hshClr('#E2D96E'),
        catch: _hshClr('#e49191'),
        change: _hshClr('#E2D96E'),
        rbe: _hshClr('#E2D96E'),
        complete: _hshClr('#C0EDC0'),
        comment: _hshClr(),
        csv: _hshClr('#DEBD5C'),
        debug: _hshClr('#87a980'),
        delay: _hshClr('#E6E0F8'),
        exec: _hshClr('darksalmon'),
        feedparse: _hshClr('#C0DEED'),
        file: _hshClr('BurlyWood'),
        'file in': _hshClr('BurlyWood'),
        function: _hshClr('#fdd0a2'),
        html: _hshClr('#DEBD5C'),
        'http response': _hshClr('rgb(231, 231, 174)'),
        'http in': _hshClr('rgb(231, 231, 174)'),
        'http request': _hshClr('rgb(231, 231, 174)'),
        inject: _hshClr('#a6bbcf'),
        join: _hshClr('#E2D96E'),
        json: _hshClr('#DEBD5C'),
        junction: _hshClr('rgb(217, 217, 217)'),
        'link in': _hshClr('#ddd'),
        'link out': _hshClr('#ddd'),
        'link call': _hshClr('#ddd'),
        'mqtt in': _hshClr('#d8bfd8'),
        'mqtt out': _hshClr('#d8bfd8'),
        'tcp in': _hshClr('silver'),
        'tcp out': _hshClr('silver'),
        'tcp request': _hshClr('silver'),
        'udp in': _hshClr('silver'),
        'udp out': _hshClr('silver'),
        markdown: _hshClr('#DEBD5C'),
        postgresql: _hshClr('#5b85a7'),
        range: _hshClr('#E2D96E'),
        sort: _hshClr('#E2D96E'),
        split: _hshClr('#E2D96E'),
        subflow: _hshClr('#ddd'),
        switch: _hshClr('#E2D96E'),
        trigger: _hshClr('#E6E0F8'),
        template: _hshClr('rgb(243, 181, 103)'),

        // Dashboard 1.0
        ui_button: _hshClr('rgb(176, 223, 227)'),
        ui_list: _hshClr('rgb( 63, 173, 181)'),
        ui_svg_graphics: _hshClr('rgb( 63, 173, 181)'),
        ui_template: _hshClr('rgb( 63, 173, 181)'),
        ui_toast: _hshClr('rgb(119, 198, 204)'),
        ui_upload: _hshClr('rgb( 63, 173, 181)'),
        ui_audio: _hshClr('rgb(119, 198, 204)'),
        ui_chart: _hshClr('rgb(119, 198, 204)'),
        ui_gauge: _hshClr('rgb(119, 198, 204)'),
        ui_text: _hshClr('rgb(119, 198, 204)'),
        ui_date_picker: _hshClr('rgb(176, 223, 227)'),
        ui_dropdown: _hshClr('rgb(176, 223, 227)'),
        ui_form: _hshClr('rgb(176, 223, 227)'),
        ui_numeric: _hshClr('rgb(176, 223, 227)'),
        ui_slider: _hshClr('rgb(176, 223, 227)'),
        ui_switch: _hshClr('rgb(176, 223, 227)'),
        ui_text_input: _hshClr('rgb(176, 223, 227)'),
        ui_colour_picker: _hshClr('rgb(176, 223, 227)'),

        // Dashboard 2.0
        'ui-button': _hshClr('rgb(160, 230, 236)'),
        'ui-button-group': _hshClr('rgb(160, 230, 236)'),
        'ui-chart': _hshClr('rgb(90, 210, 220)'),
        'ui-control': _hshClr('rgb(32, 160, 170)'),
        'ui-dropdown': _hshClr('rgb(160, 230, 236)'),
        'ui-event': _hshClr('rgb(32, 160, 170)'),
        'ui-form': _hshClr('rgb(160, 230, 236)'),
        'ui-gauge': _hshClr('rgb(90, 210, 220)'),
        'ui-markdown': _hshClr('rgb(39, 183, 195)'),
        'ui-notification': _hshClr('rgb(90, 210, 220)'),
        'ui-radio-group': _hshClr('rgb(160, 230, 236)'),
        'ui-slider': _hshClr('rgb(160, 230, 236)'),
        'ui-switch': _hshClr('rgb(160, 230, 236)'),
        'ui-table': _hshClr('rgb(90, 210, 220)'),
        'ui-template': _hshClr('rgb(39, 183, 195)'),
        'ui-text': _hshClr('rgb(90, 210, 220)'),
        'ui-text-input': _hshClr('rgb(160, 230, 236)'),

        'websocket in': _hshClr('rgb(215, 215, 160)'),
        'websocket out': _hshClr('rgb(215, 215, 160)'),
        yaml: _hshClr('#DEBD5C'),
        xml: _hshClr('#DEBD5C'),

        /* private nodes for this instane */
        BlogPages: _hshClr('#ddeeff'),
        BlogDetails: _hshClr('#ddeeff'),
        BlogPageInfo: _hshClr('#ddeeff'),
        BlogChanges: _hshClr('#ddeeff'),
        PubMedium: _hshClr('#ddee44'),

        Topic: _hshClr('#d0c9f6'),
        Observation: _hshClr('#f4adf3'),
        Question: _hshClr('#e0a4f3'),
        Thought: _hshClr('#cb9cf3'),
        Idea: _hshClr('#88baff'),
        Analogy: _hshClr('#86bfff'),
        Aphorism: _hshClr('#84c3ff'),
        Poesie: _hshClr('#83c7ff'),
        Humour: _hshClr('#81ccff'),
        Treasure: _hshClr('#7fd0ff'),
        Consequence: _hshClr('#f6c1cc'),
        Advantage: _hshClr('#efacbf'),
        Disadvantage: _hshClr('#e796b1'),
        Text: _hshClr('#c8ffb5'),
        'Blog-Post': _hshClr('#d0fdc2'),
        Comment: _hshClr('#d9fcce'),
        'Code-Base': _hshClr('#e1fbda'),
        Sketch: _hshClr('#e1fbda'),
        Inspiration: _hshClr('#dfdfb6'),
        Quote: _hshClr('#e5e5c0'),
        Definition: _hshClr('#eaebca'),
        Book: _hshClr('#f0f0d4'),
        Author: _hshClr('#f5f6de'),

        'nnb-input-node': _hshClr('#ffefef'),
        'nnb-layer-node': _hshClr('#ffffef'),
        'nnb-output-node': _hshClr('#efefef'),
        'nnb-backprop': _hshClr('#e3edef'),
        'nnb-trainer': _hshClr('#e5e4ef'),

        Seeker: _hshClr('#e5e4ef'),
        Sink: _hshClr('#e5e4ef'),
        Screenshot: _hshClr('#e5e4ef'),
        Orphans: _hshClr('#e5e4ef'),
        IsMobile: _hshClr('#e5e4ef'),
        Navigator: _hshClr('#e5e4ef'),
        DrawSVG: _hshClr('#e5e4ef'),
        GetFlows: _hshClr('#e5e4ef'),
        SendFlow: _hshClr('#e5e4ef'),
        TriggerImport: _hshClr('#e5e4ef'),

        // common contrib nodes
        cronplus: _hshClr('#a6bbcf'),
        'i2c scan': _hshClr('rgb(227, 82, 83)'),
        'i2c in': _hshClr('rgb(227, 82, 83)'),
        'i2c out': _hshClr('rgb(227, 82, 83)'),

        'jimp-image': _hshClr('#ffaaaa'),
        'image viewer': _hshClr('#ffaaaa'),
        'annotate-image': _hshClr('#f1c2f0'),

        'buffer-maker': _hshClr('#0090d4'),
        'buffer-parser': _hshClr('#0090d4'),

        'FINS Read': _hshClr('#0090d4'),
        'FINS Write': _hshClr('#0090d4'),
        'FINS Read Multiple': _hshClr('#0090d4'),
        'FINS Transfer': _hshClr('#0090d4'),
        'FINS Fill': _hshClr('#0090d4'),
        'FINS Control': _hshClr('#0090d4'),

        's7comm read': _hshClr('#009999'),
        's7comm write': _hshClr('#009999'),

        'MC Read': _hshClr('#0090d4'),
        'MC Write': _hshClr('#0090d4'),

        'modbus-response': _hshClr('#E9967A'),
        'modbus-read': _hshClr('#E9967A'),
        'modbus-getter': _hshClr('#E9967A'),
        'modbus-write': _hshClr('#E9967A'),
        'modbus-flex-getter': _hshClr('#E9967A'),
        'modbus-flex-write': _hshClr('#E9967A'),
        'modbus-flex-server': _hshClr('#E9967A'),
        'modbus-flex-connector': _hshClr('#E9967A'),
        'modbus-response-filter': _hshClr('#E9967A'),
        'modbus-flex-sequencer': _hshClr('#E9967A'),
        'modbus-flex-fc': _hshClr('#E9967A'),
        'modbus-server': _hshClr('#E9967A'),
        'modbus-queue-info': _hshClr('#E9967A'),

        'OpcUa-Item': _hshClr('#3FADB5'),
        'OpcUa-Client': _hshClr('#3FADB5'),
        'OpcUa-Browser': _hshClr('#3FADB5'),
        'OpcUa-Server': _hshClr('#3FADB5'),
        'OpcUa-Event': _hshClr('#3FADB5'),
        'OpcUa-Method': _hshClr('#3FADB5'),
        'OpcUa-Rights': _hshClr('#3FADB5'),
        'OpcUa-Discovery': _hshClr('#3FADB5'),

        's7 in': _hshClr('#3FADB5'),
        's7 out': _hshClr('#3FADB5'),
        's7 control': _hshClr('#3FADB5'),

        // S7 Suite: @flowfuse-certified-nodes/s7 and node-red-contrib-s7-suite
        's7-read': _hshClr('#4FC3F7'),
        's7-write': _hshClr('#4FC3F7'),
        's7-trigger': _hshClr('#4FC3F7'),
        's7-browse': _hshClr('#4FC3F7'),
        's7-control': _hshClr('#4FC3F7'),

        // CIP Suite: @flowfuse-certified-nodes/cip-suite
        'cip-read': _hshClr('#999999'),
        'cip-write': _hshClr('#999999'),
        'cip-browse': _hshClr('#999999'),
        'cip-raw': _hshClr('#999999'),
        'cip-subscribe': _hshClr('#999999'),
        'cip-discover': _hshClr('#999999'),
        'cip-controller': _hshClr('#999999'),
        'cip-pccc-read': _hshClr('#999999'),
        'cip-pccc-write': _hshClr('#999999'),
        'cip-sync': _hshClr('#999999'),
        'cip-energy': _hshClr('#999999'),

        // OPC UA: @flowfuse-certified-nodes/opcua
        'OpcUa-Client2-Browse': _hshClr('#C0DEED'),
        'OpcUa-Client2-Call': _hshClr('#C0DEED'),
        'OpcUa-Client2-Explore': _hshClr('#C0DEED'),
        'OpcUa-Client2-ExtensionObject': _hshClr('#C0DEED'),
        'OpcUa-Client2-FileOperation': _hshClr('#C0DEED'),
        'OpcUa-Client2-HistoryRead': _hshClr('#C0DEED'),
        'OpcUa-Client2-Monitor': _hshClr('#C0DEED'),
        'OpcUa-Client2-MonitorEvent': _hshClr('#C0DEED'),
        'OpcUa-Client2-Read': _hshClr('#C0DEED'),
        'OpcUa-Client2-Write': _hshClr('#C0DEED'),

        // RTSP: @flowfuse-certified-nodes/rtsp (BurlyWood)
        'ff-rtsp': _hshClr('#DEB887'),

        // Kafka: @flowfuse-certified-nodes/ffcn-kafka (no colour set, so the editor uses its default #ddd)
        'Kafka Admin': _hshClr('#ddd'),
        'Kafka Commit': _hshClr('#ddd'),
        'Kafka Consumer': _hshClr('#ddd'),
        'Kafka Consumer Group': _hshClr('#ddd'),
        'Kafka Offset': _hshClr('#ddd'),
        'Kafka Producer': _hshClr('#ddd'),
        'Kafka Rollback': _hshClr('#ddd'),

        // FlowFuse specific
        'project link out': _hshClr('#87D8CF'),
        'project link in': _hshClr('#87D8CF'),
        'project link call': _hshClr('#87D8CF'),

        // ff mqtt nodes
        'ff-mqtt-in': _hshClr('#d8bfd8'),
        'ff-mqtt-out': _hshClr('#d8bfd8'),

        // ff tables
        'tables-query': _hshClr('#ffffff'),

        // ff schemas
        'schema-validator': _hshClr('#DEBD5C'),

        // ff questdb
        'questdb-write': _hshClr('#9B59B6'),
        'questdb-query': _hshClr('#8E44AD'),
        'questdb-mapper': _hshClr('#A569BD'),

        // mcp nodes
        'mcp-tool': _hshClr('#87ceeb'),
        'mcp-resource': _hshClr('#98fb98'),
        'mcp-prompt': _hshClr('#ffd700'),
        'mcp-response': _hshClr('#ffa500'),

        // onnx nodes
        'advanced-ai': _hshClr('#f69e00'),
        'image-classification': _hshClr('#f69e00'),
        'image-depth': _hshClr('#f69e00'),
        'object-detection': _hshClr('#f69e00'),

        // victron nodes
        'victron-virtual-switch': _hshClr('#f7ab3e'),
        'victron-virtual': _hshClr('#f7ab3e'),
        'victron-inject': _hshClr('#f7ab3e'),
        'vrm-api': _hshClr('#f7ab3e'),

        'victron-input-accharger': _hshClr('#4790d0'),
        'victron-input-acload': _hshClr('#4790d0'),
        'victron-input-acsystem': _hshClr('#4790d0'),
        'victron-input-alternator': _hshClr('#4790d0'),
        'victron-input-battery': _hshClr('#4790d0'),
        'victron-input-dcdc': _hshClr('#4790d0'),
        'victron-input-dcload': _hshClr('#4790d0'),
        'victron-input-dcsource': _hshClr('#4790d0'),
        'victron-input-dcsystem': _hshClr('#4790d0'),
        'victron-input-dess': _hshClr('#4790d0'),
        'victron-input-digitalinput': _hshClr('#4790d0'),
        'victron-input-ess': _hshClr('#4790d0'),
        'victron-input-evcharger': _hshClr('#4790d0'),
        'victron-input-fuelcell': _hshClr('#4790d0'),
        'victron-input-generator': _hshClr('#4790d0'),
        'victron-input-gps': _hshClr('#4790d0'),
        'victron-input-gridmeter': _hshClr('#4790d0'),
        'victron-input-inverter': _hshClr('#4790d0'),
        'victron-input-meteo': _hshClr('#4790d0'),
        'victron-input-motordrive': _hshClr('#4790d0'),
        'victron-input-multi': _hshClr('#4790d0'),
        'victron-input-pulsemeter': _hshClr('#4790d0'),
        'victron-input-pump': _hshClr('#4790d0'),
        'victron-input-pvinverter': _hshClr('#4790d0'),
        'victron-input-relay': _hshClr('#4790d0'),
        'victron-input-settings': _hshClr('#4790d0'),
        'victron-input-solarcharger': _hshClr('#4790d0'),
        'victron-input-switch': _hshClr('#4790d0'),
        'victron-input-system': _hshClr('#4790d0'),
        'victron-input-tank': _hshClr('#4790d0'),
        'victron-input-temperature': _hshClr('#4790d0'),
        'victron-input-vebus': _hshClr('#4790d0'),

        'victron-output-accharger': _hshClr('#4790d0'),
        'victron-output-acsystem': _hshClr('#4790d0'),
        'victron-output-battery': _hshClr('#4790d0'),
        'victron-output-charger': _hshClr('#4790d0'),
        'victron-output-dcdc': _hshClr('#4790d0'),
        'victron-output-dess': _hshClr('#4790d0'),
        'victron-output-ess': _hshClr('#4790d0'),
        'victron-output-evcharger': _hshClr('#4790d0'),
        'victron-output-generator': _hshClr('#4790d0'),
        'victron-output-inverter': _hshClr('#4790d0'),
        'victron-output-multi': _hshClr('#4790d0'),
        'victron-output-pump': _hshClr('#4790d0'),
        'victron-output-pvinverter': _hshClr('#4790d0'),
        'victron-output-relay': _hshClr('#4790d0'),
        'victron-output-settings': _hshClr('#4790d0'),
        'victron-output-solarcharger': _hshClr('#4790d0'),
        'victron-output-switch': _hshClr('#4790d0'),
        'victron-output-vebus': _hshClr('#4790d0'),

        'victron-input-custom': _hshClr('#f7ab3e'),
        'victron-output-custom': _hshClr('#f7ab3e'),
        
        _default: _hshClr()
    }

    // #endregion

    // #region "Helper Functions"

    function hasProperty (obj, prop) {
        if (obj === null || obj === undefined) {
            return false
        }
        return Object.prototype.hasOwnProperty.call(obj, prop)
    }

    function getNodeImage (type) {
        let imgName = imgByType[type]
        if (!imgName) {
            if (type.startsWith('subflow:')) {
                imgName = imgByType.subflow
            } else if (type.startsWith('ui-')) {
                imgName = imgByType['ui-template']
            } else if (type.startsWith('ui_')) {
                imgName = imgByType.ui_template
            }
        }
        return imgName ? imageNameToContent[imgName] || '' : ''
    }

    function getNodeColor (type) {
        type = type || '_default'
        let colors = colorByType[type]
        if (!colors) {
            if (type.startsWith('subflow:')) {
                colors = colorByType.subflow
            } else if (type.startsWith('ui-')) {
                colors = colorByType['ui-template']
            } else if (type.startsWith('ui_')) {
                colors = colorByType.ui_template
            }
        }
        return colors || colorByType._default
    }

    function getNodeDimensions (node) {
        let dimensions = widthHeightByType[node.type] || widthHeightByType._default
        // label hidden?
        if (node.type !== 'junction') {
            // override if l is a boolean
            if (node.l === false) {
                dimensions = widthHeightByType._default_no_label
            } else if (node.l === true) {
                dimensions = widthHeightByType._default
            }
        }
        return dimensions
    }

    function showsLabel (node) {
        let show = true // by default, most nodes show label
        if (node.type === 'link out' || node.type === 'link in') {
            show = false // by default, these nodes do not show label
        }
        if (node.type === 'junction' || node.type === 'tab' || node.type === 'subflow') {
            return show
        }
        if (node.l === false) {
            show = false
        } else if (node.l === true) {
            show = true
        }
        return show
    }

    function _hshClr (fill, stroke) {
        return {
            fill: fill || '#ffffff',
            stroke: stroke || 'rgb(153, 153, 153)'
        }
    }

    function getDocument () {
        if (typeof document !== 'undefined') {
            return document
        }
        if (typeof globalThis.__document !== 'undefined') {
            return globalThis.__document
        }

        const args = Array.prototype.slice.call(arguments) || [this]
        for (const arg of args) {
            const argClassName = arg && arg.constructor && arg.constructor.name
            if (argClassName === 'HTMLDocument') {
                return arg
            } else if (argClassName === 'HTMLDivElement' || argClassName === 'HTMLBodyElement' || argClassName === 'HTMLHtmlElement' || argClassName === 'HTMLElement') {
                return arg.ownerDocument
            } else if (argClassName === 'SVGElement' || argClassName === 'SVGSVGElement') {
                return arg.ownerDocument
            }
        }
        // if we reach here, return see if window is available
        if (typeof window !== 'undefined') {
            return window.document
        }
        // if we reach here, return null
        return null
    }

    function clamp (val, min, max, def) {
        const isNumber = (typeof val === 'number') && !isNaN(val)
        if (!isNumber) {
            return def || min
        }
        return Math.min(Math.max(val, min), max)
    }

    function hasScrollbars (container) {
        const hasHorizontalScrollbar = container.scrollWidth > container.clientWidth
        const hasVerticalScrollbar = container.scrollHeight > container.clientHeight
        return {
            hasHorizontalScrollbar,
            hasVerticalScrollbar
        }
    }

    /**
     *
     * @param {SVGSVGElement} svg
     * @param {HTMLElement} container
     */
    function setupZoom (svg, container) {
        let originalScale = 1
        const transform = svg.getAttribute('transform')
        if (transform) {
            const scale = transform.match(/scale\(([^,]+)\)/)
            if (scale) {
                originalScale = clamp(parseFloat(scale[1] || 1), 0.25, 3, 1)
            }
        }

        // get the first child g element of the svg element
        const mainSvgGroup = svg.querySelector('g.outerContainer')

        // initialize the scale
        updateScale(mainSvgGroup, originalScale, true)

        container.onwheel = function (e) {
            if (e.ctrlKey || e.metaKey) {
                // zoom in/out
                e.preventDefault()
                let scale = getScale(mainSvgGroup)
                scale = scale - (Math.sign(e.deltaY) * 0.075)
                scale = clamp(scale, 0.20, 3, 1)
                updateScale(mainSvgGroup, scale)
            }
        }

        const zoomControls = createZoomControls(container)
        zoomControls.zoomIn.onclick = function () {
            const scale = clamp(getScale(mainSvgGroup) + 0.1, 0.20, 3, 1)
            updateScale(mainSvgGroup, scale)
        }

        zoomControls.zoomOut.onclick = function () {
            const scale = clamp(getScale(mainSvgGroup) - 0.1, 0.20, 3, 1)
            updateScale(mainSvgGroup, scale)
        }

        zoomControls.zoomReset.onclick = function () {
            resetScale(mainSvgGroup)
            resetScroll(container.querySelector('.red-ui-workspace-chart'))
        }
    }

    function getScale (svg) {
        return parseFloat(svg.getAttribute('_scale_current') || 1)
    }

    function updateScale (mainSvgGroup, scale, setAsDefault = false) {
        mainSvgGroup.setAttribute('transform', `scale(${scale})`)
        const svg = mainSvgGroup.ownerSVGElement || mainSvgGroup
        svg.style.width = `${workspaceSize.width * scale}px` // cause scrollbars to size correctly
        svg.style.height = `${workspaceSize.height * scale}px` // cause scrollbars to size correctly
        mainSvgGroup.setAttribute('_scale_current', scale)
        if (setAsDefault) {
            mainSvgGroup.setAttribute('_scale_original', scale)
        }
    }

    function updateScroll (container, scrollX, scrollY, setAsDefault = false) {
        container.scrollLeft = scrollX
        container.scrollTop = scrollY
        if (setAsDefault) {
            container.setAttribute('_scroll_x', scrollX)
            container.setAttribute('_scroll_y', scrollY)
        }
    }

    function resetScroll (container) {
        container.scrollLeft = container.getAttribute('_scroll_x') || 0
        container.scrollTop = container.getAttribute('_scroll_y') || 0
    }
    function resetScale (svg) {
        const scale = svg.getAttribute('_scale_original') || 1
        updateScale(svg, scale)
    }

    function autoLayout (svg, flow, renderOpts) {
        const computedAutoScaleAndScroll = (renderOpts.autoZoom || renderOpts.autoScroll) ? computeAutoLayout(flow, renderOpts) : null
        svg = svg.ownerSVGElement || svg
        if (renderOpts.zoom) {
            if (computedAutoScaleAndScroll && renderOpts.autoZoom) {
                const mainSvgGroup = svg.querySelector('g.outerContainer')
                updateScale(mainSvgGroup, computedAutoScaleAndScroll.scale, true)
            }
        }
        if (computedAutoScaleAndScroll && renderOpts.autoScroll) {
            updateScroll(svg.parentElement, computedAutoScaleAndScroll.scrollX, computedAutoScaleAndScroll.scrollY, true)
        }
        return computedAutoScaleAndScroll
    }

    function saveLayout (svg, renderOpts, flowid) {
        // save the current scroll and scale values in the container as attributes
        const container = svg.parentElement
        const outerContainer = svg.querySelector('g.outerContainer')
        const scrollX = container.scrollLeft
        const scrollY = container.scrollTop
        const scale = getScale(outerContainer)
        const id = flowid || renderOpts.flowId || 'global'
        // console.log("Saving layout", { id, scrollX, scrollY, scale })
        container.setAttribute(`data-tab-${id}-x`, scrollX)
        container.setAttribute(`data-tab-${id}-y`, scrollY)
        container.setAttribute(`data-tab-${id}-scale`, scale)
    }

    function restoreLayout (svg, renderOpts, flowid) {
        // restore the scroll and scale values from the container attributes
        const container = svg.parentElement
        const outerContainer = svg.querySelector('g.outerContainer')
        const id = flowid || renderOpts.flowId || 'global'
        const scrollX = container.getAttribute(`data-tab-${id}-x`)
        const scrollY = container.getAttribute(`data-tab-${id}-y`)
        const scale = container.getAttribute(`data-tab-${id}-scale`)
        // console.log("Restoring layout", { id, scrollX, scrollY, scale })
        if (typeof scrollX === 'string' && typeof scrollY === 'string') {
            updateScroll(container, scrollX, scrollY)
        }
        if (typeof scale === 'string') {
            updateScale(outerContainer, scale)
        }
    }

    function clearSavedLayout (svg) {
        const container = svg.parentElement
        const outerContainer = svg.querySelector('g.outerContainer')
        for (const key in outerContainer.dataset) {
            if (/^tab-\w+-.*/.test(key)) {
                container.removeAttribute(key)
            }
        }
    }

    function computeAutoLayout (flow, renderOpts) {
        // compute the Scale and Scroll values best suited to put the flow into view
        // by scanning for most extreme node positions (taking into account node size)
        const SCALE_MIN = 0.2
        const SCALE_MAX = 1.0
        const workspaceChart = renderOpts.container.querySelector('.red-ui-workspace-chart')
        const containerRect = workspaceChart.getBoundingClientRect()
        const containerWidth = containerRect.width - 25 // 25 is the scrollbar width
        const containerHeight = containerRect.height - 25 // 25 is the scrollbar height

        let minX = workspaceSize.width
        let minY = workspaceSize.height
        let maxX = 0
        let maxY = 0
        const flowId = renderOpts.flowId
        const flowNodes = flow.filter((node) => node.type !== 'tab' && node.type !== 'subflow' && node.z === flowId)
        if (flowNodes.length === 0) {
            return { scale: 1, scrollX: 0, scrollY: 0 }
        }
        for (const node of flowNodes) {
            if (node.type === 'tab' || node.type === 'subflow' || node.type === 'junction') {
                continue
            }
            const x = node.x || 0
            const y = node.y || 0
            const nodeDimensions = getNodeDimensions(node)
            const halfW = ((nodeDimensions.width || 100) / 2)
            const halfH = ((nodeDimensions.height || 30) / 2)
            const realX1 = x - halfW
            const realY1 = y - halfH
            const realX2 = x + halfW
            const realY2 = y + halfH
            minX = Math.min(minX, realX1)
            minY = Math.min(minY, realY1)
            maxX = Math.max(maxX, realX2)
            maxY = Math.max(maxY, realY2)
        }

        // calculate the scale
        let scale = 1
        const dx = maxX - minX
        const dy = maxY - minY
        const scaleWidth = containerWidth / dx
        const scaleHeight = containerHeight / dy
        if (dx > containerWidth || dy > containerHeight) {
            scale = Math.min(scaleWidth, scaleHeight)
            // reduce the scale a bit to make sure the nodes are not at the edge
            scale = scale * 0.95
        }
        scale = clamp(scale, SCALE_MIN, SCALE_MAX, 1)

        // calculate the scroll
        let scrollX = minX
        let scrollY = minY

        if (scrollX < 50) {
            scrollX = 0
        }
        if (scrollY < 40) {
            scrollY = 0
        }

        if (scrollX > 0) {
            scrollX -= 50
        }
        if (scrollY > 0) {
            scrollY -= 40
        }
        scrollX = clamp(scrollX * scale, 0, workspaceChart.scrollWidth) // clamp to 0 - scrollWidth
        scrollY = clamp(scrollY * scale, 0, workspaceChart.scrollHeight) // clamp to 0 - scrollHeight
        return { scale, scrollX, scrollY, minX, minY, maxX, maxY }
    }

    /**
     * Creates a container which is an outer div for containing the SVG
     * @param {HTMLElement} container
     * @returns {HTMLDivElement}
     */
    function createWorkspaceContainer (container) {
        const doc = getDocument(container, this)
        const div = doc.createElement('div')
        div.classList.add('red-ui-workspace-chart')
        if (!container) {
            return div
        }
        container.appendChild(div)
        return div
    }

    /**
     * Creates a container for displaying the source code of the flow
     * * The container is a <pre> element with a <code> child element.
     * * The <code> element has the class "lang-json hljs language-json"
     * * The content of the <code> element is the JSON stringified version of the content parameter.
     * @param {HTMLElement} container - the container to append the source container to
     * If no container is provided, a new <pre> element will be created and returned
     * @param {String|Array<FlowNode>} content - the content to display in the source container
     * @param {Boolean} [hidden=true] - if true, the source container will be hidden by default
     * @returns {HTMLPreElement}
     */
    function createSourceContainer (container, content, hidden = true) {
        const doc = getDocument(container, this)
        const pre = doc.createElement('pre')
        pre.classList.add('red-ui-workspace-source')
        if (hidden) {
            pre.classList.add('hidden')
        }
        pre.setAttribute('data-code-wrap', 'json')
        const code = doc.createElement('code')
        code.classList.add('lang-json', 'hljs', 'language-json')
        if (typeof content === 'object') {
            code.textContent = JSON.stringify(content, null, 2)
        } else if (typeof content === 'string') {
            code.textContent = content
        } else {
            code.textContent = '// No content available'
        }
        pre.appendChild(code)
        if (container) {
            container.appendChild(pre)
        }
        return pre
    }

    function createToolbar (container) {
        const doc = getDocument(container, this)
        if (!doc) {
            return null
        }
        let toolbar = container.querySelector('.toolbar')
        if (toolbar) {
            return toolbar
        }
        toolbar = doc.createElement('div')
        toolbar.classList.add('toolbar')
        if (container) {
            container.appendChild(toolbar)
        }
        return toolbar
    }

    function createCompareControls (container) {
        const doc = getDocument(container, this)
        if (!doc) { return null }
        let toolbar = container.querySelector('.toolbar')
        if (!toolbar) {
            toolbar = createToolbar(container)
        }
        let compareControls = toolbar.querySelector('.compare-controls')
        if (compareControls) {
            return toolbar.querySelector('.flow-compare-slider')
        }
        compareControls = createHTMLElement('div', null, 'button-group compare-controls', null, toolbar)
        const slider = createHTMLElement('input', null, 'flow-compare-slider', null, compareControls)
        slider.type = 'range'
        slider.min = '0'
        slider.max = '100'
        return slider
    }

    function createZoomControls (container) {
        const doc = getDocument(container, this)
        if (!doc) { return null }
        let toolbar = container.querySelector('.toolbar')
        if (!toolbar) {
            toolbar = createToolbar(container)
        }
        let zoomControls = toolbar.querySelector('.zoom-controls')
        if (zoomControls) {
            return {
                zoomIn: toolbar.querySelector('.zoom-in'),
                zoomOut: toolbar.querySelector('.zoom-out'),
                zoomReset: toolbar.querySelector('.zoom-reset')
            }
        }
        zoomControls = doc.createElement('div')
        zoomControls.classList.add('zoom-controls')
        zoomControls.classList.add('button-group')
        const zoomIn = doc.createElement('button')
        zoomIn.classList.add('red-ui-footer-button', 'icon-button-bg', 'zoom-in')
        zoomIn.innerHTML = '+'
        zoomIn.title = 'Zoom In (Ctrl + Mouse Wheel Up)'
        const zoomReset = doc.createElement('button')
        zoomReset.classList.add('red-ui-footer-button', 'icon-button-bg', 'zoom-reset')
        zoomReset.title = 'Zoom & Scroll Reset'
        const zoomOut = doc.createElement('button')
        zoomOut.classList.add('red-ui-footer-button', 'icon-button-bg', 'zoom-out')
        zoomOut.innerHTML = '-'
        zoomOut.title = 'Zoom Out (Ctrl + Mouse Wheel Down)'

        zoomControls.appendChild(zoomOut)
        zoomControls.appendChild(zoomReset)
        zoomControls.appendChild(zoomIn)

        if (toolbar) {
            toolbar.appendChild(zoomControls)
        }
        return {
            zoomIn,
            zoomOut,
            zoomReset
        }
    }

    function createSourceControls (container) {
        const doc = getDocument(container, this)
        if (!doc) { return null }
        let toolbar = container.querySelector('.toolbar')
        if (!toolbar) {
            toolbar = createToolbar(container)
        }
        let sourceControls = toolbar.querySelector('.source-controls')
        if (sourceControls) {
            return {
                viewSource: toolbar.querySelector('.view-source')
            }
        }
        sourceControls = doc.createElement('div')
        sourceControls.classList.add('source-controls')
        sourceControls.classList.add('button-group')
        const viewSourceBtn = doc.createElement('button')
        viewSourceBtn.classList.add('red-ui-footer-button', 'icon-button-bg', 'view-source')
        viewSourceBtn.title = 'Toggle Flows / Source'
        sourceControls.appendChild(viewSourceBtn)

        toolbar.appendChild(sourceControls)

        return {
            viewSource: viewSourceBtn
        }
    }

    function createCopyControls (container) {
        const doc = getDocument(container, this)
        if (!doc) { return null }
        let toolbar = container.querySelector('.toolbar')
        if (!toolbar) {
            toolbar = createToolbar(container)
        }
        let copyControls = toolbar.querySelector('.copy-controls')
        if (copyControls) {
            return {
                copy: toolbar.querySelector('.copy-flow'),
                download: toolbar.querySelector('.download-flow')
            }
        }
        copyControls = doc.createElement('div')
        copyControls.classList.add('copy-controls')
        copyControls.classList.add('button-group')
        const copyBtn = doc.createElement('button')
        copyBtn.classList.add('red-ui-footer-button', 'icon-button-bg', 'copy-flow')
        copyBtn.title = 'Copy Flow to Clipboard'

        const downloadBtn = doc.createElement('button')
        downloadBtn.classList.add('red-ui-footer-button', 'icon-button-bg', 'download-flow')
        downloadBtn.title = 'Download Flows'

        copyControls.appendChild(copyBtn)
        copyControls.appendChild(downloadBtn)

        if (toolbar) {
            toolbar.appendChild(copyControls)
        }
        return {
            copy: copyBtn,
            download: downloadBtn
        }
    }

    /**
     * Toggles between the source view and the flow view.
     * @param {Event} evt - the event that triggered the toggle
     */
    function toggleSourceView (evt) {
        // toggle the source view of the flows
        evt.preventDefault()
        evt.stopPropagation()
        const workspace = evt.target.parentElement.parentElement.parentElement.querySelector('.red-ui-workspace-chart')
        if (!workspace) {
            console.warn('No container found for source view toggle')
            return
        }
        const container = workspace.parentElement
        const tabs = container.querySelector('.red-ui-tabs')
        const sourceView = container.querySelector('.red-ui-workspace-source')
        const zoomControls = container.querySelector('.zoom-controls')
        if (sourceView && sourceView.classList.contains('hidden')) {
            // source view is hidden, show it
            sourceView.classList.remove('hidden')
            workspace.classList.add('hidden')
            tabs.classList.add('hidden')
            zoomControls?.classList.add('hidden')
        } else {
            // source view is visible, hide it
            sourceView.classList.add('hidden')
            workspace.classList.remove('hidden')
            tabs.classList.remove('hidden')
            zoomControls?.classList.remove('hidden')
        }
    }

    function download (event, data, mimeType, filename, callback) {
        // download the data as a file
        callback = callback || function () {}
        let dataString = data || []
        if (typeof dataString === 'object') {
            dataString = JSON.stringify(dataString, null, 2)
        } else if (typeof dataString !== 'string') {
            dataString = dataString.toString()
        }
        const theEventDoc = event && event.target && event.target.ownerDocument
        const doc = getDocument(theEventDoc, this)
        const blob = new Blob([dataString], { type: mimeType })
        const url = URL.createObjectURL(blob)
        const el = doc.createElement('a')
        el.style.display = 'none'
        el.href = url
        el.download = filename
        el.style.position = 'fixed'
        el.style.top = '0'
        el.style.left = '0'
        try {
            doc.body.appendChild(el)
            el.focus()
            el.click(event)
            URL.revokeObjectURL(url)
            callback(null, true)
        } catch (error) {
            callback(error, false)
            console.error('failed to download', error)
        } finally {
            doc.body.removeChild(el)
        }
    }

    function copyToClipboard (event, data, callback) {
        callback = callback || function () {}
        let dataString = data || []
        if (typeof dataString === 'object') {
            dataString = JSON.stringify(dataString, null, 0)
        } else if (typeof dataString !== 'string') {
            dataString = dataString.toString()
        }
        const theEventDoc = event && event.target && event.target.ownerDocument
        const doc = getDocument(theEventDoc, this)
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(dataString)
                .then(function () {
                    callback(null, true)
                }).catch(function (err) {
                    callback(err, false)
                })
            return
        }
        // fallback to execCommand
        const el = doc.createElement('textarea')
        el.value = dataString
        el.style.position = 'fixed'
        el.style.top = '0'
        el.style.left = '0'

        try {
            doc.body.appendChild(el)
            el.focus()
            el.select()
            const result = doc.execCommand('copy')
            callback(null, result)
            console.info('failed to copy', result)
        } catch (error) {
            console.error('failed to copy', error)
        } finally {
            doc.body.removeChild(el)
        }
    }

    /**
     * Generates a default SVG element with the required groups:
     * @param {Document} doc
     * @param {HTMLElement} [container]
     * @param {Object} [options]
     * @param {Boolean} [options.addDefaultLayer] - whether to add the default layer group
     * @param {Number} [options.layer] - the layer index, used for visually comparing flows
     * @returns {SVGSVGElement}
     */
    function createDefaultSVG (container, { addDefaultLayer = true, layer = 0 } = {}) {
        const doc = getDocument(container, this)
        const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
        svg.setAttribute('style', `width:${workspaceSize.width}px; height:${workspaceSize.height}px;`)
        container.appendChild(svg)
        // add defs
        const defs = doc.createElementNS('http://www.w3.org/2000/svg', 'defs')
        svg.appendChild(defs)
        // add the grid pattern and glow filter to defs
        const filterDef = `
        <pattern id="grid" width="${gridSize}" height="${gridSize}" patternUnits="userSpaceOnUse">
            <path d="M ${gridSize} 0 L 0 0 0 ${gridSize}" fill="none" stroke="rgb(208, 208, 208)" stroke-width="1" shape-rendering="geometricprecision"></path>
        </pattern>
        <filter id="node-glow" x="-5000%" y="-5000%" width="10000%" height="10000%">
            <feFlood result="flood" flood-color="#7d26cd" flood-opacity="0.8"></feFlood>
            <feComposite in="flood" result="mask" in2="SourceGraphic" operator="in"></feComposite>
            <feMorphology in="mask" result="dilated" operator="dilate" radius="2"></feMorphology>
            <feGaussianBlur in="dilated" result="blurred" stdDeviation="5">
                <animate attributeName="stdDeviation" values="5;0;5" dur="1s" repeatCount="indefinite"></animate>
            </feGaussianBlur>
            <feMerge>
                <feMergeNode in="blurred"></feMergeNode>
                <feMergeNode in="SourceGraphic"></feMergeNode>
            </feMerge>
        </filter>`
        defs.innerHTML = filterDef

        const outerContainer = createSvgElement('g', { class: 'outerContainer' })
        svg.appendChild(outerContainer)
        if (addDefaultLayer) {
            createSVGLayer(svg, { layer })
        }
        return svg
    }

    /**
     * Create a SVG element with the given type and attributes
     * @param {Document} doc  - The document to create the SVG element in
     * @param {String} type - The type of the SVG element
     * @param {Object.<string, string>} [attributes] - An object with the attributes of the SVG element in the form {attr: value}
     * @returns
     */
    function createSvgElement (type, attributes, parent) {
        const doc = getDocument(parent, this)
        const el = doc.createElementNS('http://www.w3.org/2000/svg', type)
        if (typeof attributes === 'object') {
            for (const attr in attributes) {
                el.setAttribute(attr, attributes[attr])
            }
        }
        if (parent) {
            parent.appendChild(el)
        }
        return el
    }

    /**
     * Adds an outer `g` to the SVG element with the required groups for generating a flow
     * @param {SVGSVGElement} svg
     * @param {Object} [options]
     * @param {Number} [options.layer] - the layer index, used for visually comparing flows
     * @returns {SVGGElement}
     */
    function createSVGLayer (svg, { layer = 0, opacity = 1 } = {}) {
        // check and create if necessary the outerContainer.
        // The grid will be added to this container alongside (but before) any layers
        let outerContainer = svg.querySelector('g.outerContainer')
        if (!outerContainer) {
            outerContainer = createSvgElement('g', { class: 'outerContainer' }, svg)
        }

        if (!outerContainer.querySelector('g.flow_grid')) {
            createSvgElement('g', { class: 'flow_grid' }, outerContainer)
        }

        // Create the layer container and all of its groups where the flow will be rendered
        let flowLayer = outerContainer.querySelector(`g.flow-layer-${layer}`)
        if (!flowLayer) {
            flowLayer = createSvgElement('g', { class: `flow-layer-${layer || 0}` }, outerContainer)
        }
        // clear layer contents (if any)
        while (flowLayer.firstChild) {
            flowLayer.removeChild(flowLayer.firstChild)
        }
        flowLayer.setAttribute('opacity', opacity)

        createSvgElement('g', 'flow_group_elements', flowLayer)
        createSvgElement('g', 'flow_group_select', flowLayer)
        createSvgElement('g', 'flow_wires', flowLayer)
        createSvgElement('g', 'flow_nodes', flowLayer)
        return flowLayer
    }

    /**
     * Draw the Workspace Grid into the SVG element
     * @param {SVGGElement} gEl The `g` element in which to draw the grid
     * @returns void
     */
    function drawSVGGrid (gEl) {
        if (gEl.childNodes.length > 0) {
            return // grid already drawn
        }
        // create <rect width="100%" height="100%" fill="url(#grid)"
        const gridRect = createSvgElement('rect', {
            width: `${workspaceSize.width}px`,
            height: `${workspaceSize.height}px`,
            fill: 'url(#grid)'
        }, gEl)
        gridRect.style.transform = 'translate(-1px, -1px)'
    }

    /**
     * Creates an HTML element and returns it. If `parent` is provided, the element is appended to the parent
     * @param {String} tag - The tag name of the HTML element to create
     * @param {Object<string:any>} [attributes] - An object with the attributes of the HTML element in the form {attr: value}
     * @param {*} [classes] - A string or an array of strings with the classes to add to the HTML element
     * @param {*} [textContent] - The text content of the HTML element
     * @param {HTMLElement} [parent] - The parent element to append the created element to
     * @returns {HTMLElement}
     */
    function createHTMLElement (tag, attributes, classes, textContent, parent) {
        const doc = getDocument(parent, this)
        const el = doc.createElement(tag)
        if (typeof attributes === 'object') {
            for (const attr in attributes) {
                el.setAttribute(attr, attributes[attr])
            }
        }
        if (classes && typeof classes === 'string') {
            el.classList.add(...classes.split(' '))
        } else if (Array.isArray(classes)) {
            el.classList.add(...classes)
        }
        if (typeof textContent === 'string') {
            el.textContent = textContent
        }
        if (parent) {
            parent.appendChild(el)
        }
        return el
    }

    function diffProcessor (diff, opts) {
        const changeList = []
        const tabs = {}
        const keysChanged = new Set([...Object.keys(diff.changed), ...Object.keys(diff.added), ...Object.keys(diff.deleted), ...Object.keys(diff.moved), ...Object.keys(diff.positionChanged)])

        const v1 = diff.currentConfig
        const v2 = diff.newConfig

        function getDifferences () {
            const changes = []
            if (keysChanged.size === 0) {
                return changes
            }

            // Always start with a global tab
            tabs.global = {
                id: 'global',
                v1: { tab: { nodes: v1.globals } },
                v2: { tab: { nodes: v2.globals } }
            }

            // Add the flow tabs
            for (const tabId of [...v1.tabOrder, ...v2.tabOrder]) {
                const v1Tab = v1.tabs[tabId]
                const v2Tab = v2.tabs[tabId]
                const v1Order = v1.tabOrder.indexOf(tabId)
                const v2Order = v2.tabOrder.indexOf(tabId)
                tabs[tabId] = {
                    id: tabId,
                    v1: { order: v1Order, tab: v1Tab },
                    v2: { order: v2Order, tab: v2Tab }
                }
            }

            // Add the subflows as tabs too
            const v1SubFlowKeys = Object.keys(v1.subflows)
            const v2SubFlowKeys = Object.keys(v2.subflows)
            for (const subFlowId of [...v1SubFlowKeys, ...v2SubFlowKeys]) {
                if (tabs[subFlowId]) { continue } // already got this one
                const v1SubFlow = v1.subflows[subFlowId]
                const v2SubFlow = v2.subflows[subFlowId]
                tabs[subFlowId] = {
                    id: subFlowId,
                    v1: { tab: v1SubFlow },
                    v2: { tab: v2SubFlow }
                }
            }

            // scan each tab and populate the change list
            for (const tabId of Object.keys(tabs)) {
                changes.push(...getTabChanges(diff, tabs[tabId], opts?.allChanges))
            }

            // return unique entries
            const seen = new Set()
            return changes.filter(change => {
                const movedZ = change.prop === 'z' && change.diffType === 'moved'
                const key = `${movedZ ? '*' : change.tab}-${change.item}-${change.diffType}-${change.prop}-${change.value1}-${change.value2}`
                if (seen.has(key)) { return false }
                seen.add(key)
                return true
            })
        }

        function formatChange (tab, item, diffType, prop, value1, value2) {
            const change = { tab, item, diffType, prop, value1, value2, toString: () => '' }
            const addQuotes = (v) => v ? `'${v}'` : '\'\''
            const getName = (node) => node ? addQuotes(getNodeLabel(node)) : "'n/a'"
            const _tab = diff.currentConfig.all[tab] || diff.newConfig.all[tab]
            const tabName = getName(_tab)
            const _item = diff.currentConfig.all[item] || diff.newConfig.all[item]
            const v1node = item === 'tab' ? _tab : diff.currentConfig.all[item]
            const v2node = item === 'tab' ? _tab : diff.newConfig.all[item]
            // const v1orv2 = (v1node || v2node)
            // const type = v1node && v1node.type
            const thisType = item === 'tab' ? 'tab' : 'node'
            // const v1NodeName = (v1node && (v1node.name || v1node.label || v1node.id)) || '-'
            // const v2NodeName = (v2node && (v2node.name || v2node.label || v2node.id)) || '-'
            const wireChange = /wires\[\d+\]/.test(prop)
            let wireText = ''
            if (wireChange) {
                if (change.value1 && !change.value2) {
                    wireText = `had wire removed from ${getName(v1node)}`
                } else if (!change.value1 && change.value2) {
                    wireText = `was wired up to ${getName(v2node)}`
                }
            }
            const movedFrom = value1 && (prop === 'z' || /wires\[\d+\]/.test(prop)) ? diff.currentConfig.all[value1] : null
            const movedTo = value2 && (prop === 'z' || /wires\[\d+\]/.test(prop)) ? diff.newConfig.all[value2] : null

            change.toString = function () {
                const stringBuilder = []
                switch (diffType) {
                case 'deleted':
                    stringBuilder.push('deleted', thisType, getName(_item))
                    break
                case 'added':
                    stringBuilder.push('added', thisType, getName(_item))
                    break
                case 'moved':
                    stringBuilder.push(getName(_item), 'moved from ', getName(movedFrom), 'to', getName(movedTo))
                    break
                case 'changed':
                    if (prop === 'g') {
                        if (value1 && !value2) {
                            stringBuilder.push(tabName, getName(_item), 'was removed from group', addQuotes(getName(value1)))
                        } else if (!value1 && value2) {
                            stringBuilder.push(tabName, getName(_item), 'was added to group', addQuotes(getName(value2)))
                        } else {
                            stringBuilder.push(tabName, getName(_item), 'moved group from', addQuotes(value1), 'to', addQuotes(value2))
                        }
                    } else if (wireChange) {
                        stringBuilder.push(tabName, getName(_item), wireText)
                    } else if (item === 'tab') {
                        stringBuilder.push('tab', tabName, 'property', addQuotes(change.prop), 'was', addQuotes(change.value1 || '') + ', now', addQuotes(change.value2 || ''))
                    } else {
                        stringBuilder.push(getName(_item), 'property', addQuotes(change.prop), 'was', addQuotes(change.value1 || ''), 'now', addQuotes(change.value2 || ''))
                    }
                    break
                case 'positionChanged':
                    stringBuilder.push(getName(_item), 'moved from', change.value1, 'to', change.value2)
                    break
                default:
                    stringBuilder.push(tabName, getName(_item), addQuotes(change.prop), 'was', addQuotes(change.value1 || ''), 'now', addQuotes(change.value2 || ''))
                    break
                }
                return stringBuilder.join(' ')
            }
            return change
        }

        /**
         *
         * @param {*} diff - The diff containing the changes
         * @param {*} tab
         * @returns
         */
        function getTabChanges (diff, tab, allChanges) {
            /** A key-value pair of node id to node object */
            const v1Nodes = diff.currentConfig.all
            /** A key-value pair of node id to node object */
            const v2Nodes = diff.newConfig.all

            const changes = []
            if (!tab.v1 || !tab.v2) {
                if (tab.v1) {
                    changes.push(formatChange(tab.id, tab.id, 'tab', 'deleted', tab.v1, null))
                }
                if (tab.v2) {
                    changes.push(formatChange(tab.id, tab.id, 'tab', 'added', null, tab.v2))
                }
                return changes
            }

            const t1props = tab.v1?.tab ? { ...tab.v1.tab.n } : {}
            t1props.order = tab.v1?.order
            const t2props = tab.v2?.tab ? { ...tab.v2.tab.n } : {}
            t2props.order = tab.v2?.order
            const t1nodes = tab.v1?.tab?.nodes || []
            const t2nodes = tab.v2?.tab?.nodes || []

            changes.push(...getItemDifferences(tab.id, 'tab', '', 'changed', t1props, t2props))
            const t1NodeIds = t1nodes.map(n => n.id)
            const t2NodeIds = t2nodes.map(n => n.id)
            const tabKeysChanged = new Set([...t1NodeIds, ...t2NodeIds].filter(id => keysChanged.has(id)))
            const numberOrNull = v => (typeof v !== 'number' ? null : v)
            const copyObjectWithoutProps = (props, obj) => {
                const newObj = { ...obj }
                for (const prop of props) {
                    delete newObj[prop]
                }
                return newObj
            }
            for (const changeId of tabKeysChanged) {
                const v1node = v1Nodes[changeId]
                const v2node = v2Nodes[changeId]
                const v1andv2 = !!(v1node && v2node)

                if (diff.deleted[changeId]) {
                    changes.push(...getItemDifferences(tab.id, changeId, '', 'deleted', v1node, v2node))
                    continue
                }
                if (diff.added[changeId]) {
                    changes.push(...getItemDifferences(tab.id, changeId, '', 'added', v1node, v2node))
                    continue
                }
                if (v1andv2) {
                    let otherChanges = true
                    if (diff.moved[changeId]) {
                        changes.push(...getItemDifferences(tab.id, changeId, '', 'moved', { z: v1node.z }, { z: v2node.z }))
                    }
                    if (diff.positionChanged[changeId]) {
                        if (!allChanges) otherChanges = false // position changes indicate no other changes
                        const v1Obj = { x: numberOrNull(v1node.x), y: numberOrNull(v1node.y) }
                        const v2Obj = { x: numberOrNull(v2node.x), y: numberOrNull(v2node.y) }
                        const v1ObjStr = JSON.stringify(v1Obj)
                        const v2ObjStr = JSON.stringify(v2Obj)
                        changes.push(...getItemDifferences(tab.id, changeId, 'position', 'positionChanged', v1ObjStr, v2ObjStr))
                    }
                    if (otherChanges) {
                        const v1obj = copyObjectWithoutProps(['x', 'y', 'z', 'w', 'h'], v1node)
                        const v2obj = copyObjectWithoutProps(['x', 'y', 'z', 'w', 'h'], v2node)
                        changes.push(...getItemDifferences(tab.id, changeId, '', 'changed', v1obj, v2obj))
                    }
                }
            }
            return changes
        }

        function getItemDifferences (tabId, itemId, prop, changeType, value1, value2) {
            const diffList = []
            if (changeType === 'deleted') {
                diffList.push(formatChange(tabId, itemId, changeType, prop, value1 ? '' : 'deleted', value2 ? '' : 'deleted'))
            } else if (changeType === 'added') {
                diffList.push(formatChange(tabId, itemId, changeType, prop, value1 ? 'added' : '', value2 ? 'added' : ''))
            } else if (typeof value1 !== typeof value2) {
                diffList.push(formatChange(tabId, itemId, 'changed', prop, value1 || '', value2 || ''))
            } else if (Array.isArray(value1) || Array.isArray(value2)) {
                const arr1 = Array.isArray(value1) ? value1 : []
                const arr2 = Array.isArray(value2) ? value2 : []
                const len = Math.max(arr1.length, arr2.length)
                for (let i = 0; i < len; i++) {
                    const thisProp = prop ? `${prop}[${i}]` : `[${i}]`
                    const v1val = arr1[i]
                    const v2val = arr2[i]
                    diffList.push(...getItemDifferences(tabId, itemId, thisProp, changeType || 'changed', v1val, v2val))
                }
            } else if (value1 && value2 && typeof value1 === 'object' && typeof value2 === 'object') {
                const keys = [...new Set([...Object.keys(value1), ...Object.keys(value2)])]
                for (const key of keys) {
                    const keyNeedsBrackets = /[^a-zA-Z0-9_$]/.test(key)
                    const thisProp = prop ? (keyNeedsBrackets ? `${prop}["${key}"]` : `${prop}.${key}`) : (keyNeedsBrackets ? `["${key}"]` : key)
                    const v1val = value1[key]
                    const v2val = value2[key]
                    diffList.push(...getItemDifferences(tabId, itemId, thisProp, changeType || 'changed', v1val, v2val))
                }
            } else if (value1 !== value2) {
                diffList.push(formatChange(tabId, itemId, changeType, prop, value1, value2))
            }
            return diffList
        }

        changeList.push(...getDifferences())

        return {
            get changes () {
                return changeList
            },
            get diff () {
                return diff
            },
            get tabs () {
                return tabs
            },
            getNodeInfo (nodeId) {
                return {
                    propertiesChanged: changeList.filter(c => c.itemId === nodeId && c.tab !== nodeId),
                    v1: v1.all[nodeId],
                    v2: v2.all[nodeId]
                }
            },
            getTabInfo (tabId) {
                return {
                    propertiesChanged: changeList.filter(c => c.tab === tabId && c.itemId === 'tab'),
                    nodesChanged: changeList.filter(c => c.tab === tabId && c.itemId !== 'tab'),
                    v1: tabs[tabId],
                    v2: tabs[tabId]
                }
            }
        }
    }

    // TODO: Generating the diff table is disabled - requires more work
    /**
     * Renders a table of differences in the given container
     * @param {HTMLElement} container - the container to create the diff table in
     * @param {*} diff
     * @returns
     */
    // function diffTableCreate (container, changes) {
    //     const doc = getDocument(container, this)
    //     let diffTbl = container.querySelector('.diff-table ')
    //     if (!diffTbl) {
    //         diffTbl = createHTMLElement('table', { class: 'diff-table' }, null, null, container)
    //     }
    //     while (diffTbl.firstChild) {
    //         diffTbl.removeChild(diffTbl.firstChild)
    //     }

    //     // add a row for each change in differ.changes
    //     for (const change of changes) {
    //         const tr = createHTMLElement('tr', null, null, null, diffTbl)
    //         const tdItemInfo = createHTMLElement('td', null, null, null, tr)
    //         const td1div = createHTMLElement('div', null, 'diff-info', null, tdItemInfo)
    //         const spanType = createHTMLElement('span', { title: change.diffType }, `diff-type diff-type-${change.diffType}`, ' ', td1div)
    //         const spanText = createHTMLElement('span', null, `diff-type-text diff-type-text-${change.diffType}`, change.item, td1div)

    //         const tabDiv = container.parentElement.parentElement.querySelector('.red-ui-tabs')
    //         const workspaceChart = container.parentElement.parentElement.querySelector('.red-ui-workspace-chart')
    //         const slider = container.parentElement.parentElement.querySelector('.flow-compare-slider')

    //         const tdProp = createHTMLElement('td', null, null, change.prop, tr)
    //         const tdV1 = createHTMLElement('td', null, null, '', tr)
    //         const t1V1Div = createHTMLElement('div', null, 'diff-value diff-value-1', null, tdV1)
    //         const v1ItemButton = createHTMLElement('button', { 'data-item-id': change.item, 'data-tab-id': change.tab, 'data-diff-type': change.diffType }, null, 'v1', t1V1Div)
    //         const t1V1Span = createHTMLElement('span', null, null, change.value1 || '', t1V1Div)

    //         const tdV2 = createHTMLElement('td', null, null, '', tr)
    //         const t1V2Div = createHTMLElement('div', null, 'diff-value diff-value-2', null, tdV2)
    //         const v2ItemButton = createHTMLElement('button', { 'data-item-id': change.item, 'data-tab-id': change.tab, 'data-diff-type': change.diffType }, null, 'v2', t1V2Div)
    //         const t1V2Span = createHTMLElement('span', null, null, change.value2 || '', t1V2Div)

    //         if (change.diffType === 'added') {
    //             v1ItemButton.disabled = true
    //             v2ItemButton.onclick = function () { change.highlight(1) }
    //         } else if (change.diffType === 'deleted') {
    //             v2ItemButton.disabled = true
    //             v1ItemButton.onclick = function () { change.highlight(0) }
    //         } else {
    //             v1ItemButton.onclick = function () { change.highlight(0) }
    //             v2ItemButton.onclick = function () { change.highlight(1) }
    //         }
    //     }
    //     return diffTbl
    // }

    /**
     *
     * @param {FlowRendererOptions} renderOpts - rendering options
     * @param {HTMLElement} [container] - the container element (if omitted, renderopts.container is used)
     * @returns {Array<string>}
     */
    function getScope (renderOpts) {
        const container = renderOpts?.container
        const dtl = new Set()
        const scope = renderOpts?.scope || ''
        if (scope && typeof scope === 'string') {
            dtl.add(scope)
        } else if ((Array.isArray(scope) || scope instanceof DOMTokenList) && scope.length > 0) {
            dtl.add(...scope)
        } else if (container?.classList?.length) {
            dtl.add(...container.classList)
        }
        if (dtl.size === 0) {
            dtl.add('flow-renderer')
        }
        return [...dtl]
    }

    /** @returns {SVGGElement} */
    function getFlowLayer (svg, layer) {
        return svg.querySelector(`g.flow-layer-${layer || 0}`)
    }

    function getCSS (scope) {
        // normalize the scope(s)
        if (scope && (scope.length && typeof scope !== 'string' && typeof scope[0] === 'string')) {
            scope = [...scope].join(' ')
        }
        scope = scope || '.flow-renderer'
        scope = scope.split(' ').map(s => `.${s}`).join(' ').trim()
        const css = `
        :root {
            --red-ui-view-grid-color: #eee;
            --red-ui-view-border: 1px solid #bbbbbb;
            --red-ui-node-border: #999;
            --red-ui-node-port-background: #d9d9d9;
            --red-ui-workspace-button-color: #333;
            --red-ui-workspace-button-background: #f3f3f3;

            --red-ui-primary-font: Helvetica Neue, Arial, Helvetica, sans-serif;
            --red-ui-primary-font-size: 14px;
            --red-ui-monospace-font: Menlo, Consolas, DejaVu Sans Mono, Courier, monospace;
            --red-ui-primary-background: #f3f3f3;

            --red-ui-form-background: #fff;
            --red-ui-form-placeholder-color: #aaa;
            --red-ui-form-text-color: #555;
            --red-ui-form-text-color-disabled: #bbb;
            --red-ui-form-input-focus-color: rgba(85, 150, 230, 0.8);
            --red-ui-form-input-border-color: #ccc;
            --red-ui-form-input-border-selected-color: #aaa;
            --red-ui-form-input-border-error-color: rgb(214, 97, 95);
            --red-ui-form-input-background: #fff;
            --red-ui-form-input-background-disabled: #f9f9f9;
            --red-ui-form-button-background: #efefef;

            --red-ui-diff-state-color: #555;
            --red-ui-diff-state-prefix-color: #888;
            --red-ui-diff-state-added: #009900;
            --red-ui-diff-state-deleted: #f80000;
            --red-ui-diff-state-changed: #f89406;
            --red-ui-diff-state-moved: #3f81b3;
        }
        ${scope} .diff-table {
            width: 100%;
            font-size: var(--red-ui-primary-font-size);
            font-family: var(--red-ui-primary-font);
        }
        ${scope} .diff-table thead tr {
            font-weight: bold;
            padding: 2px 4px;
            /* bottom border only */
            border-bottom: 3px solid #ddd;
        }
        ${scope} .diff-table td {
            padding: 2px 4px;
            border-bottom: 1px solid #ddd;
        }
        ${scope} .diff-table .diff-info {
            display: flex;
            align-items: center;
            gap: 4px;
        }
        ${scope} .diff-value button {
            height: 20px;
            width: 20px;
            padding: 1px;
        }
        ${scope} .diff-value span {
            margin-left: 4px;
            margin-top: 2px;
        }
        ${scope} .diff-type {
            height: 14px;
            width: 14px;
            margin: 2px;
        }
        ${scope} .diff-type-text {
            flex-grow: 1;
        }
        ${scope} .diff-type-moved {
            background-color: var(--red-ui-diff-state-moved);
        }
        ${scope} .diff-type-added {
            background-color: var(--red-ui-diff-state-added);
        }
        ${scope} .diff-type-deleted {
            background-color: var(--red-ui-diff-state-deleted);
        }
        ${scope} .diff-type-changed {
            background-color: var(--red-ui-diff-state-changed);
        }
        ${scope} .diff-type-positionChanged {
            background-color: var(--red-ui-diff-state-changed);
        }

        .red-ui-editor {
            font-size: var(--red-ui-primary-font-size);
            font-family: var(--red-ui-primary-font);
            padding: 0;
            margin: 0;
            background: var(--red-ui-primary-background);
            color: var(--red-ui-primary-text-color);
            line-height: 20px
        }
        ${scope} {
            position: relative;
        }
        /* Source view */
        ${scope} pre.red-ui-workspace-source {
            height: 100%;
            overflow: auto;
            width: 100%;
            font-family: var(--red-ui-monospace-font);
            background-color: #f7f7f7;
        }
        /* Chart view */
        ${scope} .red-ui-workspace-chart {
            box-sizing: border-box;
            border: var(--red-ui-view-border);
            border-radius: 0 4px 4px 4px;
            overflow: scroll;
            height: 100%;
            width: 100%;
        }
        ${scope} div.red-ui-footer {
            height: 20px
        }
        ${scope}.has-tabs div.red-ui-workspace-chart {
            height: calc(100% - 34px);
        }
        ${scope} svg {
            position: relative;
            width: 100%;
            height: 100%;
            min-height: 250px;
            margin: auto;
            display: block;
            border-radius: 2px;
        }
        ${scope} svg {
            cursor: default;
        }
        ${scope} svg .group-text-label {
            font-family: Helvetica Neue, Arial, Helvetica, sans-serif;
            font-size: 14px;
        }
        ${scope} svg .node-text-label {
            font-family: Helvetica Neue, Arial, Helvetica, sans-serif;
            font-size: 14px;
            dominant-baseline: middle;
        }
        ${scope} svg .subflow-node-text-label {
            color: rgb(85, 85, 85);
            dominant-baseline: middle;
            font-family: Helvetica Neue, Arial, Helvetica, sans-serif;
            font-size: 10px;
            line-height: 20px;
            pointer-events: none;
            text-anchor: middle;
            user-select: none
        }
        ${scope} svg .subflow-node-text-label-number {
            color: rgb(85, 85, 85);
            dominant-baseline: middle;
            font-family: Helvetica Neue, Arial, Helvetica, sans-serif;
            font-size: 16px;
            line-height: 20px;
            pointer-events: none;
            text-anchor: middle;
            user-select: none
        }

        ${scope} svg .node {
            fill-opacity: 1;
            stroke-width: 1px;
        }
        ${scope} svg .link {
            stroke: #999;
            stroke-width: 3;
            fill: none;
        }
        ${scope} svg .link-highlight, .node-highlight {
            stroke: rgb(255, 127, 14);
        }
        ${scope} svg .node-highlight {
            stroke-width: 3px;
        }
        ${scope} .tab-glow {
            border-radius: 2px;
            animation: tab-glow-animation 1s infinite;
        }
        @keyframes tab-glow-animation {
            0% {
                box-shadow: 0 0 0px 0px #7d26cddd;
            }
            50% {
                box-shadow: 0 0 10px 5px #7d26cddd;
            }
            100% {
                box-shadow: 0 0 0px 0px #7d26cddd;
            }
        }

        ${scope} svg .node-disabled {
            stroke-dasharray: 8,3;
            fill-opacity: 0.5;
        }
        ${scope} svg .group-highlight {
            stroke: rgb(255, 127, 14);
            stroke-width: 4px;
            fill: rgb(255, 127, 14);
            fill-opacity: 0.2;
        }
        ${scope} svg .link-disabled {
            stroke-dasharray: 10,8 !important;
            stroke-width: 2 !important;
            stroke: rgb(204, 204, 204);
        }
        ${scope} svg .grid-line {
            shape-rendering: geometricprecision;
            stroke: rgb(238, 238, 238);
            stroke-width: 1px;
            fill: none;
        }
        ${scope} svg .red-ui-flow-port {
            stroke-width: 1px;
            stroke-miterlimit: 4;
            fill: var(--red-ui-node-port-background);
        }
        ${scope} svg .red-ui-flow-port-input {
            stroke-width: 1px;
            stroke-miterlimit: 4;
            fill: var(--red-ui-node-port-background);
        }
        ${scope} svg .flow-render-error {
            background-color: rgb(54, 52, 52); 
            color: rgb(196, 59, 59); 
            width: 100%;
        }
        ${scope} svg text {
            user-select: none;
        }
        ${scope} .red-ui-tabs {
            display: flex;
        }
        ${scope} .red-ui-tab {
            padding: 6px 12px;
            box-sizing: border-box;
            display: block;
            border: 1px solid #bbbbbb;
            border-right: none;
            background-color: #f0f0f0;
            max-width: 200px;
            max-height: 34px; /* for calculating svg height */
            height: 34px; /* for calculating svg height */
            width: 14%;
            overflow: hidden;
            white-space: nowrap;
            position: relative;
            margin-top: -1px;
            transition: 0.2s background-color;
            user-select: none;
            position: relative;
            z-index: 1;
            top: 1px;
        }
        ${scope} .red-ui-tab div.red-ui-tab-label {
            position: absolute;
            top: 7px;
            left: 10px;
        }
        ${scope} .red-ui-tab-subflow-icon {
            mask-image: url(data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAsIDAsIDQwLCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjUgMjUuOTRoN2MuNTggMCAxLS40MiAxLTF2LTJjMC0uNTgtLjQyLTEtMS0xaC03Yy0uNTggMC0xIC40Mi0xIDF2MmMwIC41OC40MiAxIDEgMXptLTE3IDEyaDdjLjU4IDAgMS0uNDIgMS0xdi0yYzAtLjU4LS40Mi0xLTEtMUg4Yy0uNTggMC0xIC40Mi0xIDF2MmMwIC41OC40MiAxIDEgMXptLS40MTYgMTFDNS42MjQgNDguOTQgNCA0Ny4zMTUgNCA0NS4zNTZWMTQuNTIyYzAtMS45NiAxLjYyNS0zLjU4MiAzLjU4NC0zLjU4MmgyNC44MzJjMS45NiAwIDMuNTg0IDEuNjIzIDMuNTg0IDMuNTgydjMwLjgzNGMwIDEuOTYtMS42MjUgMy41ODQtMy41ODQgMy41ODR6TTMyIDM2Ljk0SDE5YzAgMi4xOS0xLjgxIDQtNCA0SDd2NC40MTZjMCAuMzUuMjM1LjU4NC41ODQuNTg0aDI0LjgzMmMuMzUgMCAuNTg0LS4yMzUuNTg0LS41ODR2LTguNDE3em0xLTJ2LTZoLThjLTIuMTkgMC00LTEuODEtNC00aC0xYy00LjMzMy0uMDAyLTguNjY3LjAwNC0xMyAwdjZoOGMyLjE5IDAgNCAxLjgxIDQgNGgxM3ptMC0xNnYtNC40MThjMC0uMzUtLjIzNS0uNTgyLS41ODQtLjU4Mkg3LjU4NGMtLjM1IDAtLjU4NC4yMzMtLjU4NC41ODJ2OC40MTdjNC4zMzMuMDAyIDguNjY3LjAwMSAxMyAuMDAxaDFjMC0yLjE5IDEuODEtNCA0LTRoOHoiIGNvbG9yPSIjMDAwIiBmaWxsPSIjZmZmIi8+PC9zdmc+Cg==);
            display: inline-block;
            background-color: grey;
            margin-left: -8px;
            margin-right: 3px;
            margin-top: -1px;
            margin-bottom: 1px;
            opacity: 1;
            width: 16px;
            height: 18px;
            vertical-align: middle;
            mask-size: contain;
            mask-position: center;
            mask-repeat: no-repeat;
        }
        ${scope} .red-ui-tab-disabled-icon {
            mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100%25' height='100%25' viewBox='0 0 1536 1792' style='&%2310;'%3E%3Cscript xmlns=''/%3E%3Cpath d='M1312 893q0-161-87-295l-754 753q137 89 297 89 111 0 211.5-43.5t173.5-116.5 116-174.5 43-212.5zM313 1192l755-754q-135-91-300-91-148 0-273 73t-198 199-73 274q0 162 89 299zM1536 893q0 157-61 300t-163.5 246-245 164-298.5 61-298.5-61-245-164-163.5-246-61-300 61-299.5 163.5-245.5 245-164 298.5-61 298.5 61 245 164 163.5 245.5 61 299.5z' fill='currentColor'/%3E%3Cscript xmlns=''/%3E%3C/svg%3E");
            display: inline-block;
            background-color: grey;
            margin-left: -8px;
            margin-right: 3px;
            margin-top: 0px;
            margin-bottom: 0px;
            opacity: 1;
            width: 16px;
            height: 16px;
            vertical-align: middle;
            mask-size: contain;
            mask-position: center;
            mask-repeat: no-repeat;
            transform: translateY(-2px);
        }
        ${scope} .red-ui-tab span {
            font-size: 0.875rem;
            font-family: Helvetica Neue, Arial, Helvetica, sans-serif;
        }
        ${scope} .red-ui-tab.active {
            background-color: white;
            border-bottom-color: white;
            font-weight: bold;
        }
        ${scope} .red-ui-tab.disabled {
            border-top-style: dashed;
            border-left-style: dashed;
            font-style: italic;
        }
        ${scope} .red-ui-tab:first-child {
            border-radius: 4px 0 0 0;
        }
        ${scope} .red-ui-tab:last-child {
            border-right: 1px solid #bbbbbb;
            border-radius: 0 4px 0 0;
        }
        ${scope} .red-ui-tab:first-child:last-child {
            border-radius: 4px 4px 0 0;
        }
        ${scope} .red-ui-tab:last-child.disabled {
            border-right-style: dashed;
        }
        ${scope} .red-ui-tab:hover {
            cursor: pointer;
            background-color: white;
        }
        /* positioning of toolbar */
        ${scope} .toolbar {
            display: flex;
            flex-direction: row;
            position: absolute;
            bottom: 5px;
            right: 5px;
            opacity: 0.6;
        }
        ${scope} .toolbar:hover {
            opacity: 1;
        }
        ${scope}.has-scrollbars .toolbar {
            bottom: 24px;
            right: 24px;
        }

        ${scope} .hidden {
            display: none !important;
        }
        ${scope} .toolbar .button-group.hidden {
            display: none !important;
        }
        ${scope} .toolbar .icon-button-bg.view-source {
            background-image: url("${toolbarImages.viewSource}");
        }
        ${scope} .toolbar .icon-button-bg.download-flow {
            background-image: url("${toolbarImages.downloadFlow}");
        }
        ${scope} .toolbar .icon-button-bg.copy-flow {
            background-image: url("${toolbarImages.copyFlow}");
        }
        ${scope} .toolbar .icon-button-bg.zoom-reset {
            background-image: url("${toolbarImages.zoomReset}");
        }
        ${scope} .toolbar .icon-button-bg {
            background-repeat: no-repeat;
            background-position: center;
            background-size: 16px 16px; /* Size of the background SVG */
            background-color: transparent;
            padding: 4px;
            cursor: pointer;
            width: 24px;
            height: 24px;
            font-size: 0; /* Hide any default button text if present */
            line-height: 0; /* Hide any default button text if present */
        }

        ${scope} .toolbar .icon-button-bg:hover {
            background-color: #f0f0f0;
        }

        /* styles for button groups and buttons */
        ${scope} .button-group {
            display: flex;
            flex-direction: row;
        }
        ${scope} .button-group button {
            user-select: none;
            box-sizing: border-box;
            display: inline-block;
            text-align: center;
            cursor: pointer;
            line-height: 22px;
            height: 24px;
            color: var(--red-ui-workspace-button-color) !important;
            background: var(--red-ui-workspace-button-background);
            text-decoration: none;
            border: 1px solid var(--red-ui-form-input-border-color);
            margin: 0px;
            padding: 0px;
        }
        ${scope} .button-group button:not(:first-child) {
            border-top-left-radius: 0px;
            border-bottom-left-radius: 0px;
            border-left: none;
        }

        /* zoom controls */
        ${scope} .zoom-controls.button-group button {
            font-size: 22px;
            width: 24px;
        }

        /* copy controls */
        ${scope} .copy-controls.button-group {
            margin-right: 8px;
        }
        ${scope} .copy-controls.button-group button {
            padding: 0px 4px;
        }

        /* source controls */
        ${scope} .source-controls.button-group {
            margin-right: 8px;
        }
        ${scope} .source-controls.button-group button {
            padding: 0px 4px;
        }

        /* compare controls */
        ${scope} .compare-controls.button-group {
            margin-right: 24px;
        }
        ${scope} .compare-controls input[type='range'].flow-compare-slider {
            width: 100%;
            -webkit-appearance: none;
        }
        ${scope} input[type='range'].flow-compare-slider::-webkit-slider-runnable-track {
            height: 16px;
            background: var(--red-ui-workspace-button-background);
            border-radius: 16px;
        }
        /* Track: Mozilla Firefox */
        ${scope} input[type='range'].flow-compare-slider::-moz-range-track {
            height: 16px;
            background: var(--red-ui-workspace-button-background);
            border-radius: 16px;
        }
        `
        return css
    }

    function addStyle (doc, scope) {
        const nameSafeId = styleId + (scope ? '--' + scope.toString() : '').replace(/[^a-z0-9]/gi, '-').toLowerCase()
        let style = doc.getElementById(nameSafeId)
        if (!style) {
            style = doc.createElement('style')
            style.id = nameSafeId
            style.innerHTML = getCSS(scope)
            doc.head.appendChild(style)
        }
    }

    function resetSVG (svg, layer) {
        if (svg) {
            // TODO: remove all children from the SVG then rebuild it.
            // Additionally, use this in the CreateDefaultSVG function
            const layerGroup = svg.querySelector(`.flow-layer-${layer || 0}`)
            const subGroups = ['flow_group_elements', 'flow_group_select', 'flow_wires', 'flow_nodes']
            subGroups.forEach(groupClass => {
                const g = layerGroup.querySelector(`.${groupClass}`) || createSvgElement('g', { class: groupClass }, layerGroup)
                while (g.firstChild) {
                    g.removeChild(g.firstChild)
                }
            })
        }
    }

    // #endregion

    // #region "Node-RED src code parts"

    // SRC: https://github.com/node-red/node-red/blob/3fd2d07c759be11395615f7b1d4c97190321021d/packages/node_modules/%40node-red/editor-client/src/js/ui/diff.js#L1145
    function parseNodes (nodeList) {
        const tabOrder = []
        const tabs = {}
        const subflows = {}
        const globals = []
        const all = {}

        nodeList.forEach(function (node) {
            all[node.id] = node
            if (node.type === 'tab') {
                tabOrder.push(node.id)
                tabs[node.id] = { n: node, nodes: [] }
            } else if (node.type === 'subflow') {
                subflows[node.id] = { n: node, nodes: [] }
            }
        })

        nodeList.forEach(function (node) {
            if (node.type !== 'tab' && node.type !== 'subflow') {
                if (tabs[node.z]) {
                    tabs[node.z].nodes.push(node)
                } else if (subflows[node.z]) {
                    subflows[node.z].nodes.push(node)
                } else {
                    globals.push(node)
                }
            }
        })

        return {
            all,
            tabOrder,
            tabs,
            subflows,
            globals
        }
    }

    // SRC: https://github.com/node-red/node-red/blob/3fd2d07c759be11395615f7b1d4c97190321021d/packages/node_modules/%40node-red/editor-client/src/js/ui/diff.js#L1182
    function generateDiff (currentNodes, newNodes) {
        const currentConfig = parseNodes(currentNodes)
        const newConfig = parseNodes(newNodes)
        const added = {}
        const deleted = {}
        const changed = {}
        const positionChanged = {}
        const moved = {}

        Object.keys(currentConfig.all).forEach(function (id) {
            // const node = RED.nodes.workspace(id)||RED.nodes.subflow(id)||RED.nodes.node(id); // redundant?
            if (!hasProperty(newConfig.all, id)) {
                deleted[id] = true
                return
            }
            const currentConfigJSON = JSON.stringify(currentConfig.all[id])
            const newConfigJSON = JSON.stringify(newConfig.all[id])

            if (currentConfigJSON !== newConfigJSON) {
                changed[id] = true
                if (currentConfig.all[id].z !== newConfig.all[id].z) {
                    moved[id] = true
                } else if (
                    currentConfig.all[id].x !== newConfig.all[id].x ||
                    currentConfig.all[id].y !== newConfig.all[id].y ||
                    currentConfig.all[id].w !== newConfig.all[id].w ||
                    currentConfig.all[id].h !== newConfig.all[id].h
                ) {
                    // This node's position on its parent has changed. We want to
                    // check if this is the *only* change for this given node
                    const currentNodeClone = JSON.parse(currentConfigJSON)
                    const newNodeClone = JSON.parse(newConfigJSON)

                    delete currentNodeClone.x
                    delete currentNodeClone.y
                    delete currentNodeClone.w
                    delete currentNodeClone.h
                    delete newNodeClone.x
                    delete newNodeClone.y
                    delete newNodeClone.w
                    delete newNodeClone.h

                    if (JSON.stringify(currentNodeClone) === JSON.stringify(newNodeClone)) {
                        // Only the position has changed - everything else is the same
                        positionChanged[id] = true
                    }
                }
            }
        })
        Object.keys(newConfig.all).forEach(function (id) {
            if (!hasProperty(currentConfig.all, id)) {
                added[id] = true
            }
        })

        const diff = {
            currentConfig,
            newConfig,
            added,
            deleted,
            changed,
            positionChanged,
            moved
        }
        return diff
    }

    // SRC: https://github.com/node-red/node-red/blob/29ed5b27925e51185098a7fe3180faa4c8a734d7/packages/node_modules/%40node-red/editor-client/src/js/ui/view.js#L1057-L1179
    function generateLinkPath (origX, origY, destX, destY, sc, hasStatus = false) {
        const dy = destY - origY
        const dx = destX - origX
        const delta = Math.sqrt(dy * dy + dx * dx)
        let scale = lineCurveScale
        const scaleY = 0
        if (dx * sc > 0) {
            if (delta < node_width) {
                scale = 0.75 - 0.75 * ((node_width - delta) / node_width)
                // scale += 2*(Math.min(5*node_width,Math.abs(dx))/(5*node_width));
                // if (Math.abs(dy) < 3*node_height) {
                //     scaleY = ((dy>0)?0.5:-0.5)*(((3*node_height)-Math.abs(dy))/(3*node_height))*(Math.min(node_width,Math.abs(dx))/(node_width)) ;
                // }
            }
        } else {
            scale = 0.4 - 0.2 * (Math.max(0, (node_width - Math.min(Math.abs(dx), Math.abs(dy))) / node_width))
        }
        // function genCP (cp) {
        //     return ` M ${cp[0] - 5} ${cp[1]} h 10 M ${cp[0]} ${cp[1] - 5} v 10 `
        // }
        if (dx * sc > 0) {
            const cp = [
                [(origX + sc * (node_width * scale)), (origY + scaleY * node_height)],
                [(destX - sc * (scale) * node_width), (destY - scaleY * node_height)]
            ]
            return `M ${origX} ${origY} C ${cp[0][0]} ${cp[0][1]} ${cp[1][0]} ${cp[1][1]} ${destX} ${destY}`
            //    + ` ${genCP(cp[0])} ${genCP(cp[1])}`
        } else {
            let topX, topY, bottomX, bottomY
            let cp
            const midX = Math.floor(destX - dx / 2)
            const midY = Math.floor(destY - dy / 2)
            if (Math.abs(dy) < 10) {
                bottomY = Math.max(origY, destY) + (hasStatus ? 35 : 25)
                const startCurveHeight = bottomY - origY
                const endCurveHeight = bottomY - destY
                cp = [
                    [origX + sc * 15, origY],
                    [origX + sc * 25, origY + 5],
                    [origX + sc * 25, origY + startCurveHeight / 2],

                    [origX + sc * 25, origY + startCurveHeight - 5],
                    [origX + sc * 15, origY + startCurveHeight],
                    [origX, origY + startCurveHeight],

                    [destX - sc * 15, origY + startCurveHeight],
                    [destX - sc * 25, origY + startCurveHeight - 5],
                    [destX - sc * 25, destY + endCurveHeight / 2],

                    [destX - sc * 25, destY + 5],
                    [destX - sc * 15, destY],
                    [destX, destY]
                ]

                return 'M ' + origX + ' ' + origY +
                    ' C ' +
                    cp[0][0] + ' ' + cp[0][1] + ' ' +
                    cp[1][0] + ' ' + cp[1][1] + ' ' +
                    cp[2][0] + ' ' + cp[2][1] + ' ' +
                    ' C ' +
                    cp[3][0] + ' ' + cp[3][1] + ' ' +
                    cp[4][0] + ' ' + cp[4][1] + ' ' +
                    cp[5][0] + ' ' + cp[5][1] + ' ' +
                    ' h ' + dx +
                    ' C ' +
                    cp[6][0] + ' ' + cp[6][1] + ' ' +
                    cp[7][0] + ' ' + cp[7][1] + ' ' +
                    cp[8][0] + ' ' + cp[8][1] + ' ' +
                    ' C ' +
                    cp[9][0] + ' ' + cp[9][1] + ' ' +
                    cp[10][0] + ' ' + cp[10][1] + ' ' +
                    cp[11][0] + ' ' + cp[11][1] + ' '
                // +genCP(cp[0])+genCP(cp[1])+genCP(cp[2])+genCP(cp[3])+genCP(cp[4])
                // +genCP(cp[5])+genCP(cp[6])+genCP(cp[7])+genCP(cp[8])+genCP(cp[9])+genCP(cp[10])
            } else {
                const cp_height = node_height / 2
                const y1 = (destY + midY) / 2
                topX = origX + sc * node_width * scale
                topY = dy > 0 ? Math.min(y1 - dy / 2, origY + cp_height) : Math.max(y1 - dy / 2, origY - cp_height)
                bottomX = destX - sc * node_width * scale
                bottomY = dy > 0 ? Math.max(y1, destY - cp_height) : Math.min(y1, destY + cp_height)
                const x1 = (origX + topX) / 2
                const scy = dy > 0 ? 1 : -1
                cp = [
                    // Orig -> Top
                    [x1, origY],
                    [topX, dy > 0 ? Math.max(origY, topY - cp_height) : Math.min(origY, topY + cp_height)],
                    // Top -> Mid
                    // [Mirror previous cp]
                    [x1, dy > 0 ? Math.min(midY, topY + cp_height) : Math.max(midY, topY - cp_height)],
                    // Mid -> Bottom
                    // [Mirror previous cp]
                    [bottomX, dy > 0 ? Math.max(midY, bottomY - cp_height) : Math.min(midY, bottomY + cp_height)],
                    // Bottom -> Dest
                    // [Mirror previous cp]
                    [(destX + bottomX) / 2, destY]
                ]
                if (cp[2][1] === topY + scy * cp_height) {
                    if (Math.abs(dy) < cp_height * 10) {
                        cp[1][1] = topY - scy * cp_height / 2
                        cp[3][1] = bottomY - scy * cp_height / 2
                    }
                    cp[2][0] = topX
                }
                return 'M ' + origX + ' ' + origY +
                    ' C ' +
                    cp[0][0] + ' ' + cp[0][1] + ' ' +
                    cp[1][0] + ' ' + cp[1][1] + ' ' +
                    topX + ' ' + topY +
                    ' S ' +
                    cp[2][0] + ' ' + cp[2][1] + ' ' +
                    midX + ' ' + midY +
                ' S ' +
                    cp[3][0] + ' ' + cp[3][1] + ' ' +
                    bottomX + ' ' + bottomY +
                    ' S ' +
                        cp[4][0] + ' ' + cp[4][1] + ' ' +
                        destX + ' ' + destY

                // +genCP(cp[0])+genCP(cp[1])+genCP(cp[2])+genCP(cp[3])+genCP(cp[4])
            }
        }
    }

    // SRC: https://github.com/node-red/node-red/blob/29ed5b27925e51185098a7fe3180faa4c8a734d7/packages/node_modules/%40node-red/editor-client/src/js/ui/view.js#L3009C1-L3030C6
    function convertLineBreakCharacter (str) {
        let result = []
        const lines = str.split(/\\n /)
        if (lines.length > 1) {
            let i = 0
            for (i = 0; i < lines.length - 1; i++) {
                if (/\\$/.test(lines[i])) {
                    result.push(lines[i] + '\\n ' + lines[i + 1])
                    i++
                } else {
                    result.push(lines[i])
                }
            }
            if (i === lines.length - 1) {
                result.push(lines[lines.length - 1])
            }
        } else {
            result = lines
        }
        result = result.map(function (l) { return l.replace(/\\\\n /g, '\\n ').trim() })
        return result
    }

    // SRC: https://github.com/node-red/node-red/blob/29ed5b27925e51185098a7fe3180faa4c8a734d7/packages/node_modules/%40node-red/editor-client/src/js/ui/view.js#L2971-L2984
    function getLabelParts (str, className) {
        const lines = convertLineBreakCharacter(str)
        let width = 0
        for (let i = 0; i < lines.length; i++) {
            const calculateTextW = calculateTextDimensions(lines[i], className)[0]
            if (width < calculateTextW) {
                width = calculateTextW
            }
        }
        return {
            lines,
            width
        }
    }

    // SRC: https://github.com/node-red/node-red/blob/29ed5b27925e51185098a7fe3180faa4c8a734d7/packages/node_modules/%40node-red/editor-client/src/js/ui/view.js#L2986-L3007
    const textDimensionPlaceholder = {}
    const textDimensionCache = {}
    function calculateTextDimensions (str, className) {
        const doc = getDocument(this)
        const cacheKey = '!' + str
        if (!textDimensionPlaceholder[className]) {
            textDimensionPlaceholder[className] = doc.createElement('span')
            textDimensionPlaceholder[className].className = className
            textDimensionPlaceholder[className].style.position = 'absolute'
            textDimensionPlaceholder[className].style.top = '-1000px'
            doc.querySelector('body').appendChild(textDimensionPlaceholder[className]) // changed to dcoument.body
            textDimensionCache[className] = {}
        } else {
            if (textDimensionCache[className][cacheKey]) {
                return textDimensionCache[className][cacheKey]
            }
        }
        textDimensionPlaceholder[className].textContent = (str || '')
        const w = textDimensionPlaceholder[className].offsetWidth
        const h = textDimensionPlaceholder[className].offsetHeight
        textDimensionCache[className][cacheKey] = [w, h]
        return textDimensionCache[className][cacheKey]
    }

    /**
     * Calculate the required offsets to snap a node
     * @param {Object} node The node to calculate grid snap offsets for
     * @param {Object} [options] Options: `align` can be "nearest", "left" or "right"
     * @returns `{x:number, y:number}`  as the offsets to deduct from `x` and `y`
     */
    function calculateGridSnapOffsets (node, options) {
        if (snapGrid === false) {
            return { x: 0, y: 0 }
        }
        options = options || { align: 'nearest' }
        const gridOffset = { x: 0, y: 0 }
        const gridSize = RED.view.gridSize()
        const offsetLeft = node.x - (gridSize * Math.round((node.x - node.w / 2) / gridSize) + node.w / 2)
        const offsetRight = node.x - (gridSize * Math.round((node.x + node.w / 2) / gridSize) - node.w / 2)
        gridOffset.x = offsetRight
        if (options.align === 'right') {
            // skip - already set to right
        } else if (options.align === 'left' || Math.abs(offsetLeft) < Math.abs(offsetRight)) {
            gridOffset.x = offsetLeft
        }
        gridOffset.y = node.y - (gridSize * Math.round(node.y / gridSize))
        return gridOffset
    }

    function parseContextKey (key, defaultStore) {
        const parts = {}
        const m = /^#:\((\S+?)\)::(.*)$/.exec(key)
        if (m) {
            parts.store = m[1]
            parts.key = m[2]
        } else {
            parts.key = key
            if (defaultStore) {
                parts.store = defaultStore
            } /* else if (RED.settings.context) {
                parts.store = RED.settings.context.default;
            } */
        }
        return parts
    }

    // #endregion

    // #region "Label Functions"
    const payloadTypeLabel = (pt) => {
        switch (pt) {
        case 'str': return 'string'
        case 'num': return 'number'
        case 'bool': return 'boolean'
        case 'json': return 'json'
        case 'date': return 'timestamp'
        case 'bin': return 'binary'
        case 'env': return 'environment'
        case 'flow': return 'flow'
        case 'global': return 'global'
        default: return pt
        }
    }

    const CORE_NODES = ['inject', 'change', 'switch', 'function', 'template', 'delay', 'trigger', 'link in', 'link out', 'link call', 'watch', 'complete', 'catch', 'status', 'comment', 'debug', 'subflow', 'range', 'filter', 'rbe', 'mqtt in', 'mqtt out', 'http in', 'http response', 'http request', 'websocket in', 'websocket out', 'tcp in', 'tcp out', 'udp in', 'udp out', 'tcp request', 'split', 'join', 'sort', 'batch', 'csv', 'json', 'xml', 'yaml', 'html', 'file in', 'file', 'exec']

    const defaultLabelFunct = (node, subflowObj, flowdata) => {
        const fixedName = (node.name || subflowObj.name)
        if (fixedName) {
            return fixedName
        }

        const label = (node.label || node.info || node.text) || ''
        let betterCandidate = ''
        let temp = ''
        let name = ''
        let suffix = ''
        switch (node.type) {
        case 'file':
            name = 'write file'
        // eslint-disable-next-line no-fallthrough
        case 'file in':
            name = name || 'read file'
            temp = node.filename
            if (node.filenameType !== 'str' && node.filenameType !== 'env') { temp = '' }
            if (node.filenameType === 'env') { temp = 'env.' + temp }
            if (name === 'write file' && node.overwriteFile === 'delete') {
                return node.name || 'delete ' + temp
            } else {
                return node.name || temp || name
            }
        case 'html':
            betterCandidate = node.tag
            break
        case 'tcp in':
        case 'tcp out':
        case 'tcp request':
            name = 'tcp:'
        // eslint-disable-next-line no-fallthrough
        case 'udp in':
        case 'udp out':
            name = name || 'udp:'
            temp = (node.host || node.addr || node.server || '')
            return name + (temp ? temp + ':' : '') + (node.port || '')
        case 'debug':
            if (node.console === true || node.console === 'true') { suffix = '\t⇲' }
            if (node.targetType === 'jsonata') {
                return (node.name || 'JSONata') + suffix
            }
            if (node.complete === true || node.complete === 'true') {
                return (node.name || 'msg') + suffix
            } else {
                return (node.name || 'msg.' + ((!node.complete || node.complete === 'false') ? 'payload' : this.complete)) + suffix
            }
        }
        if (node.type && node.type.startsWith('ui-')) {
            // dashboard 2 node
            betterCandidate = node.type.replace(/^ui-/, '')
        } else if (node.type && node.type.startsWith('ui_')) {
            // dashboard 1 node
            betterCandidate = node.type.replace(/^ui_/, '')
        }
        if (betterCandidate && betterCandidate.length <= 32) {
            return betterCandidate
        }
        if (label) { return label }
        if (node.topic && node.topic.length <= 32 && CORE_NODES.includes(node.type)) {
            return node.topic
        } else {
            return node.type
        }
    }

    const injectLabelFunc = (node) => {
        let suffix = ''
        // if fire once then add small indication
        if (node.once) {
            suffix = ' ¹'
        }
        // but replace with repeat one if set to repeat
        // eslint-disable-next-line eqeqeq
        if ((node.repeat && node.repeat != 0) || node.crontab) {
            suffix = '\t↻'
        }
        if (node.name) {
            return node.name + suffix
        }
        let payload = ''
        let payloadType = 'str'
        let topic = ''
        // const hasKey = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key)
        // const hasPVPT = (obj) => hasKey(obj, 'p') && hasKey(obj, 'v')
        const customProps = node.props // && node.props.length ? node.props.filter(hasPVPT) : null;
        if (customProps) {
            for (let i = 0; i < customProps.length; i++) {
                if (customProps[i].p === 'payload') {
                    payload = ((!customProps[i].vt || customProps[i].vt === 'str') ? node.payload : customProps[i].v) || ''
                    payloadType = customProps[i].vt || node.payloadType || 'str'
                }
            }
        } else {
            payload = node.payload || ''
            payloadType = node.payloadType || 'str'
        }
        topic = node.topic || ''

        if (payloadType === 'string' ||
                payloadType === 'str' ||
                payloadType === 'num' ||
                payloadType === 'bool' ||
                payloadType === 'json') {
            if ((topic !== '') && ((topic.length + payload.length) <= 32)) {
                return topic + ':' + payload + suffix
            } else if (payload.length > 0 && payload.length < 24) {
                return payload + suffix
            } else {
                return 'inject' + suffix
            }
        } else if (payloadType === 'date' || payloadType === 'bin' || payloadType === 'env') {
            if ((topic !== '') && (topic.length <= 16)) {
                return topic + ':' + payloadTypeLabel(payloadType) + suffix
            } else {
                return payloadTypeLabel(payloadType) + suffix
            }
        } else if (payloadType === 'flow' || payloadType === 'global') {
            const key = RED.utils.parseContextKey(payload)
            return payloadType + '.' + key.key + suffix
        } else {
            return 'inject' + suffix
        }
    }

    const changeLabelFunc = (node) => {
        function prop2name (type, key) {
            const result = RED.utils.parseContextKey(key)
            return type + '.' + result.key
        }
        if (node.name) {
            return node.name
        }
        node._ = node._ || function (a, b) {
            let template = a
            switch (a) {
            case 'change.label.set': template = 'set {{property}}'; break
            case 'change.label.change': template = 'change {{property}}'; break
            case 'change.label.move': template = 'move {{property}}'; break
            case 'change.label.delete': template = 'delete {{property}}'; break
            case 'change.label.changeCount': template = 'change {{count}} properties'; break
            }
            for (const prop in b) {
                a = template.replace(new RegExp('\\{\\{' + prop + '\\}\\}', 'g'), b[prop])
            }
            return a
        }
        if (!node.rules) {
            if (node.action === 'replace') {
                return node._('change.label.set', { property: 'msg.' + node.property })
            } else if (node.action === 'change') {
                return node._('change.label.change', { property: 'msg.' + node.property })
            } else if (node.action === 'move') {
                return node._('change.label.move', { property: 'msg.' + node.property })
            } else {
                return node._('change.label.delete', { property: 'msg.' + node.property })
            }
        } else {
            if (node.rules.length === 1) {
                if (node.rules[0].t === 'set') {
                    return node._('change.label.set', { property: prop2name((node.rules[0].pt || 'msg'), node.rules[0].p) })
                } else if (node.rules[0].t === 'change') {
                    return node._('change.label.change', { property: prop2name((node.rules[0].pt || 'msg'), node.rules[0].p) })
                } else if (node.rules[0].t === 'move') {
                    return node._('change.label.move', { property: prop2name((node.rules[0].pt || 'msg'), node.rules[0].p) })
                } else {
                    return node._('change.label.delete', { property: prop2name((node.rules[0].pt || 'msg'), node.rules[0].p) })
                }
            } else {
                return node._('change.label.changeCount', { count: node.rules.length })
            }
        }
    }

    const linkCallLabelFunct = (obj, subflowObj, flowdata) => {
        if (!obj.links || obj.links.length === 0) { return obj.name || obj.type }

        let lbl

        flowdata.forEach(function (nde) {
            if (lbl) return

            if (nde.id === obj.links[0]) {
                lbl = (labelByFunct[nde.type] || defaultLabelFunct)(nde, subflowObj, flowdata)
            }
        })

        /* remember: link calls can reference nodes outside of the current flow, to solve that: given them names */
        return obj.name || lbl || obj.type
    }

    const catchLabelFunct = (obj, subflowObj, flowdata) => {
        let sublabel = ''

        if (obj.uncaught) { sublabel = ': uncaught' }
        if (obj.scope) { sublabel = ': ' + obj.scope.length }
        if (!obj.scope && !obj.uncaught) { sublabel = ': all' }

        return obj.name || (obj.type + sublabel)
    }

    const mindMapNodeLabelFunct = (obj, subflowObj, flowdata) => {
        return (obj.name || obj.label || obj.info || obj.text || '').replace(/(.{40,60})([ \n\t])/g, '$1\\n$2') +
            (obj.sumPass ? ' ⭄' : '') +
            // eslint-disable-next-line eqeqeq
            (obj.sumPassPrio && parseInt(obj.sumPassPrio) != 0 ? ' (' + obj.sumPassPrio + ')' : '')
    }

    const blogPageInfoLabel = (obj, subflowObj, flowdata) => {
        if (obj.name) { return obj.name }

        let lbl
        flowdata.forEach(function (nde) {
            if (lbl) return

            if (nde.type === 'link in' && nde.name.startsWith('[blog] ') && (nde.wires[0] || []).indexOf(obj.id) > -1) {
                lbl = nde.name.substring(7)
            }
        })

        return lbl || obj.type
    }

    const victronPaletteLabelByType = {
        'victron-virtual-switch': 'Virtual Switch',
        'victron-virtual': 'Virtual Device',
        'victron-inject': 'Inject Notification',
        'vrm-api': 'VRM API',

        'victron-input-accharger': 'AC Charger',
        'victron-input-acload': 'AC Load',
        'victron-input-acsystem': 'AC System',
        'victron-input-alternator': 'Alternator',
        'victron-input-battery': 'Battery Monitor',
        'victron-input-dcdc': 'DC-DC',
        'victron-input-dcload': 'DC Load',
        'victron-input-dcsource': 'DC Source',
        'victron-input-dcsystem': 'DC System',
        'victron-input-dess': 'Dynamic ESS',
        'victron-input-digitalinput': 'Digital Input',
        'victron-input-ess': 'ESS',
        'victron-input-evcharger': 'EV Charger',
        'victron-input-fuelcell': 'Fuel cell',
        'victron-input-generator': 'Generator',
        'victron-input-gps': 'GPS',
        'victron-input-gridmeter': 'Grid Meter',
        'victron-input-inverter': 'Inverter',
        'victron-input-meteo': 'Meteo',
        'victron-input-motordrive': 'E-drive',
        'victron-input-multi': 'Multi RS',
        'victron-input-pulsemeter': 'Pulsemeter',
        'victron-input-pump': 'Pump',
        'victron-input-pvinverter': 'PV Inverter',
        'victron-input-relay': 'Relay',
        'victron-input-settings': 'Settings',
        'victron-input-solarcharger': 'Solar Charger',
        'victron-input-switch': 'Switch',
        'victron-input-system': 'System',
        'victron-input-tank': 'Tank Sensor',
        'victron-input-temperature': 'Temperature Sensor',
        'victron-input-vebus': 'VE.Bus System',

        'victron-output-accharger': 'AC Charger Control',
        'victron-output-acsystem': 'AC System Control',
        'victron-output-battery': 'Battery Monitor Control',
        'victron-output-charger': 'Charger Control',
        'victron-output-dcdc': 'DC-DC Control',
        'victron-output-dess': 'Dynamic ESS Control',
        'victron-output-ess': 'ESS Control',
        'victron-output-evcharger': 'EV Charger Control',
        'victron-output-generator': 'GX Generator Control',
        'victron-output-inverter': 'Inverter Control',
        'victron-output-multi': 'Multi RS Control',
        'victron-output-pump': 'Pump Control',
        'victron-output-pvinverter': 'PV Inverter Control',
        'victron-output-relay': 'Relay Control',
        'victron-output-settings': 'Settings Control',
        'victron-output-solarcharger': 'Solar Charger Control',
        'victron-output-switch': 'Switch Control',
        'victron-output-vebus': 'VE.Bus System Control',

        'victron-input-custom': 'Custom Input',
        'victron-output-custom': 'Custom Control'

    }

    const victronLabelFunct = (node, subflowObj, flowdata) => {

        let altName=''
        if (node.serviceObj && node.path) {
            var svc = node.serviceObj.name;
            var path = node.pathObj.name;
            altName = "".concat(svc, " | ").concat(path);
        }
        if (node.device) {
            altName = "Virtual " + node.device;
        }

        if (node.type == 'vrm-api') {
            altName =  node.api_type
            switch (node.api_type) {
                case 'users': {
                    altName += ' - ' + (node.usersQuery || 'me')
                }
                    break;
                case 'installations': {
                    if ( node.installations === 'stats' ) {
                        altName += ' - Stats: ' + node.attribute
                    } else {
                        altName += ' - ' + node.installations
                    }
                }
                    break;
                case 'widgets': {
                    altName += ' - ' + node.widgets
                }
            }
        }

        return node.name || altName || victronPaletteLabelByType[node.type] || node.type
    }

    const labelByFunct = {
        base64: undefined,
        batch: undefined,
        catch: catchLabelFunct,
        change: changeLabelFunc,
        comment: undefined,
        csv: undefined,
        debug: undefined,
        exec: undefined,
        file: undefined,
        'file in': undefined,
        function: undefined,
        html: undefined,
        'http response': (obj, subflowObj, flowdata) => { return (obj.name || ('http' + (obj.statusCode ? ' (' + obj.statusCode + ')' : ''))) },
        'http in': (obj, subflowObj, flowdata) => { return (obj.name || ('[' + obj.method + '] ' + obj.url)) },
        'http request': undefined,
        inject: injectLabelFunc,
        join: undefined,
        json: undefined,
        junction: undefined,
        'link in': undefined,
        'link out': undefined,
        'link call': linkCallLabelFunct,
        markdown: undefined,
        postgresql: undefined,
        range: undefined,
        sort: undefined,
        split: undefined,
        switch: undefined,
        yaml: undefined,
        xml: undefined,

        /* private nodes for this instane */
        BlogPages: undefined,
        BlogDetails: undefined,
        BlogPageInfo: blogPageInfoLabel,
        PubMedium: undefined,

        Topic: mindMapNodeLabelFunct,
        Observation: mindMapNodeLabelFunct,
        Question: mindMapNodeLabelFunct,
        Thought: mindMapNodeLabelFunct,
        Idea: mindMapNodeLabelFunct,
        Analogy: mindMapNodeLabelFunct,
        Aphorism: mindMapNodeLabelFunct,
        Poesie: mindMapNodeLabelFunct,
        Humour: mindMapNodeLabelFunct,
        Treasure: mindMapNodeLabelFunct,
        Consequence: mindMapNodeLabelFunct,
        Advantage: mindMapNodeLabelFunct,
        Disadvantage: mindMapNodeLabelFunct,
        Text: mindMapNodeLabelFunct,
        'Blog-Post': mindMapNodeLabelFunct,
        Comment: mindMapNodeLabelFunct,
        Codebase: mindMapNodeLabelFunct,
        Sketch: mindMapNodeLabelFunct,
        Inspiration: mindMapNodeLabelFunct,
        Quote: mindMapNodeLabelFunct,
        Definition: mindMapNodeLabelFunct,
        Book: mindMapNodeLabelFunct,
        Author: mindMapNodeLabelFunct,

        'nnb-input-node': undefined,
        'nnb-layer-node': (obj, _sub, _flow) => { return (obj.name || (obj.actfunct + ': ' + obj.bias + ', ' + obj.threshold)) },
        'nnb-output-node': undefined,
        'nnb-backprop': undefined,
        'nnb-trainer': undefined,

        Seeker: undefined,
        Sink: undefined,
        Screenshot: undefined,
        Orphans: undefined,
        IsMobile: undefined,
        Navigator: undefined,
        DrawSVG: undefined,
        GetFlows: undefined,

        'victron-virtual-switch': victronLabelFunct,
        'victron-virtual': victronLabelFunct,
        'victron-inject': victronLabelFunct,
        'vrm-api': victronLabelFunct,

        'victron-input-accharger': victronLabelFunct,
        'victron-input-acload': victronLabelFunct,
        'victron-input-acsystem': victronLabelFunct,
        'victron-input-alternator': victronLabelFunct,
        'victron-input-battery': victronLabelFunct,
        'victron-input-dcdc': victronLabelFunct,
        'victron-input-dcload': victronLabelFunct,
        'victron-input-dcsource': victronLabelFunct,
        'victron-input-dcsystem': victronLabelFunct,
        'victron-input-dess': victronLabelFunct,
        'victron-input-digitalinput': victronLabelFunct,
        'victron-input-ess': victronLabelFunct,
        'victron-input-evcharger': victronLabelFunct,
        'victron-input-fuelcell': victronLabelFunct,
        'victron-input-generator': victronLabelFunct,
        'victron-input-gps': victronLabelFunct,
        'victron-input-gridmeter': victronLabelFunct,
        'victron-input-inverter': victronLabelFunct,
        'victron-input-meteo': victronLabelFunct,
        'victron-input-motordrive': victronLabelFunct,
        'victron-input-multi': victronLabelFunct,
        'victron-input-pulsemeter': victronLabelFunct,
        'victron-input-pump': victronLabelFunct,
        'victron-input-pvinverter': victronLabelFunct,
        'victron-input-relay': victronLabelFunct,
        'victron-input-settings': victronLabelFunct,
        'victron-input-solarcharger': victronLabelFunct,
        'victron-input-switch': victronLabelFunct,
        'victron-input-system': victronLabelFunct,
        'victron-input-tank': victronLabelFunct,
        'victron-input-temperature': victronLabelFunct,
        'victron-input-vebus': victronLabelFunct,

        'victron-output-accharger': victronLabelFunct,
        'victron-output-acsystem': victronLabelFunct,
        'victron-output-battery': victronLabelFunct,
        'victron-output-charger': victronLabelFunct,
        'victron-output-dcdc': victronLabelFunct,
        'victron-output-dess': victronLabelFunct,
        'victron-output-ess': victronLabelFunct,
        'victron-output-evcharger': victronLabelFunct,
        'victron-output-generator': victronLabelFunct,
        'victron-output-inverter': victronLabelFunct,
        'victron-output-multi': victronLabelFunct,
        'victron-output-pump': victronLabelFunct,
        'victron-output-pvinverter': victronLabelFunct,
        'victron-output-relay': victronLabelFunct,
        'victron-output-settings': victronLabelFunct,
        'victron-output-solarcharger': victronLabelFunct,
        'victron-output-switch': victronLabelFunct,
        'victron-output-vebus': victronLabelFunct,

        'victron-input-custom': victronLabelFunct,
        'victron-output-custom': victronLabelFunct,

        _default: defaultLabelFunct
    }

    function getNodeLabel (node, subflows, flowdata) {
        const lblFunct = (labelByFunct[node.type] || labelByFunct._default)
        const subflowObj = (subflows && subflows[node.type]) || {}
        return lblFunct(node, subflowObj, flowdata)
    }

    // #endregion

    // #region "Flow Rendering functions"

    /**
     * Get an array of tabs from the flow array.
     * @param {Array<Object>} flow - Node-RED flow array
     * @returns  {Array<{id: string, label: string, type: string, disabled: Boolean}>} - Array of tabs
     */
    function getFlowTabs (flow) {
        const tabs = {}
        let sfIndex = 10000
        let fIndex = 0
        for (const node of flow) {
            if (node.type === 'subflow') {
                tabs[node.id] = {
                    id: node.id,
                    label: node.name,
                    type: 'subflow',
                    disabled: node.disabled,
                    order: sfIndex++
                }
            } else if (node.type !== 'tab' && node.z) {
                if (!tabs[node.z]) {
                    tabs[node.z] = {
                        id: node.z,
                        label: 'Flow ' + (fIndex + 1),
                        type: 'tab',
                        disabled: false,
                        order: fIndex++
                    }
                }
            }
        }

        // if the flow contains real tabs, then update the tabs objects
        const flowTabs = flow.filter((d) => d.type === 'tab')
        let index = 0
        for (const flowTab of flowTabs) {
            // Only update if tabs[d.id] exists (i.e. there are nodes to show)
            if (tabs[flowTab.id]) {
                tabs[flowTab.id].label = flowTab.label || tabs[flowTab.id].label
                tabs[flowTab.id].disabled = !!flowTab.disabled
                tabs[flowTab.id].order = index++
            }
        }

        // convert tabs to an array and sort by order ascending
        const tabsArray = Object.keys(tabs).map((key) => tabs[key])
        tabsArray.sort((a, b) => a.order - b.order)

        return tabsArray
    }

    function addTab (tabContainer, tab, index, renderOpts, openTabCallback) {
        const thisId = `red-ui-tab-${index}`
        const container = renderOpts.container
        const svg = renderOpts.svg || container.querySelector('svg')
        const doc = getDocument(renderOpts.document, _this.document, container, this)
        // const name = tab.type === 'tab' ? 'Flow ' + (index + 1) : tab.label
        const name = tab.label
        let tabEl = container.querySelector(`.${thisId}`)
        if (!tabEl) {
            tabEl = doc.createElement('div')
            tabContainer.appendChild(tabEl)
            tabEl.classList.add('red-ui-tab')
            tabEl.classList.add('red-ui-tab-' + tab.type)
            // add the as a data attribute
            tabEl.setAttribute('data-flow-id', tab.id)
        }
        if (tab.disabled) {
            tabEl.classList.add('disabled')
            const img = doc.createElement('i')
            img.classList.add('red-ui-tab-disabled-icon')
            tabEl.appendChild(img)
        } else if (tab.type === 'subflow') {
            // <i class="red-ui-tab-icon" style="mask-image: url(red/images/subflow_tab.svg);"></i>
            const img = doc.createElement('i')
            img.classList.add('red-ui-tab-subflow-icon')
            tabEl.appendChild(img)
        }
        tabEl.title = name
        const nameSpan = doc.createElement('span')
        nameSpan.textContent = name
        tabEl.appendChild(nameSpan)
        tabEl.onclick = function (event) {
            saveLayout(svg, renderOpts, renderOpts.flowId)
            openTabCallback(tab.id)
            restoreLayout(svg, renderOpts, tab.id)
        }
    }
    /**
     * Normalise the flows array & return a new array of cloned flows
     * @param {Flows} flow - The flows to normalise
     * @returns {Flows}
     */
    function normaliseFlow (flow) {
        if (!Array.isArray(flow)) {
            flow = []
        }
        const result = [...flow]
        for (let i = 0; i < result.length; i++) {
            // first clone the object and all its properties and sub properties
            result[i] = JSON.parse(JSON.stringify(result[i]))
            if (!result[i].id || typeof result[i].id !== 'string') {
                result[i].id = Math.random().toString(36).substring(2, 14)
            }
        }
        return result
    }

    /**
     * Normalise the options for rendering the flows
     * NOTE: This function will also merge defaults and any data-options from the container
     * NOTE: Merge occurs in this order: defaults, container data-options, provided options
     * @param {FlowRendererOptions} [options] - The options for rendering the flows.
     */
    function normaliseOptions (options) {
        const mergeItems = [defaults]
        // see if the container has and data-options and merge those
        // data-xxx will enable the option
        // data-xxx="true" will enable the option
        // data-xxx="false" will disable the option
        if (options) {
            if (!options.scope) {
                options.scope = getScope(options)
            }
            if (options.container) {
                const containerOptions = {}
                const dataOptions = ['scope', 'gridLines', 'arrows', 'zoom', 'images', 'linkLines', 'labels', 'autoZoom', 'autoScroll', 'flowId']
                dataOptions.forEach(function (opt) {
                    if (typeof options.container.dataset[opt] === 'string') {
                        const optionValue = options.container.dataset[opt] || 'true'
                        containerOptions[opt.replace(/-/g, '')] = optionValue === 'true'
                    }
                })
                mergeItems.push(containerOptions)
            }
            mergeItems.push(options)
        }
        // merge the options
        const opts = Object.assign({}, ...mergeItems)
        return opts
    }

    /**
     * Render 2 flows overlaid on top of each other for a visual comparison.
     * @param {Array<[],[]>} flows - An array of flows to render for comparison
     * @param {*} renderOpts - Rendering options
     * @returns {{}} Comparison object containing the changes and the tabMap
     */
    function compare (flows, renderOpts) {
        if (!flows || flows.length < 2) {
            return renderFlows(flows, renderOpts)
        } if (flows.length > 2) {
            // for now, we only support comparing 2
            // the SVG and labels part of this is already capable of handling  more than 2 layers however
            // the slider needs work or some kind of selector buttons need adding to correctly transision between flows
            // Also the table comparison is only written for 2 flows
            flows.splice(2)
        }
        const tabMap = new Map()
        const diff = generateDiff(flows[0], flows[1])
        renderOpts = normaliseOptions(renderOpts)
        const comparison = diffProcessor(diff, { allChanges: !!renderOpts.allChanges })

        comparison.changes.forEach(change => {
            // attach the highlight function to each change in differ
            change.highlight = (layerNo) => highlightChangeItem(layerNo, change)
        })
        comparison.clearHighlight = clearHighlight
        comparison.tabMap = tabMap
        let persistentHighlight = !!renderOpts.persistentHighlight

        // to compare flows visually, we need to scan the flows and collect
        // all TABs (flow tabs and subflow tabs) and associate the flows with the tabs

        // then via a slider, we can compare the flows by affecting the opacity of the layers
        // There may be more than 2 flows so the slider should be able to handle multiple layers (TODO)

        // To achieve this, the SVG will contain multiple g elements, each representing a layer
        // each layer is one version of the flow, the slider will adjust the opacity of each layer
        // Additionally, since the tabs themselves may be different, we need to create also render
        // labels for all the tabs and the opacity of the tabs will also be adjusted by the slider

        // SETUP
        /** @type {Document} */
        const doc = getDocument(renderOpts.document, _this.document, renderOpts.container, this)
        /** @type {HTMLElement} */
        const container = renderOpts.container

        // add css
        addStyle(doc, renderOpts.scope)

        const hasZoom = renderOpts.zoom
        const hasGrid = renderOpts.gridLines
        renderOpts.zoom = false // disable zoom for the compare view - setup after rendering
        renderOpts.gridLines = false // disable grid lines for the compare view - setup after rendering

        // remove all elements from the container
        while (container.firstChild) {
            container.removeChild(container.firstChild)
        }

        // Create a div for the main sections (tabs, workspace, toolbar) and add to the container
        // const main = createHTMLElement('div', null, null, null, container)
        // main.style.height = renderOpts.height || container.clientHeight + 'px'
        const tabsContainer = createHTMLElement('div', null, 'red-ui-tabs', null, container)
        const workspaceContainer = createWorkspaceContainer(container)
        const svg = createDefaultSVG(workspaceContainer, { addDefaultLayer: false })
        const outerContainer = [...svg.childNodes].find(el => el.tagName === 'g' && el.classList.contains('outerContainer'))

        const slider = createCompareControls(container)
        slider.type = 'range'
        slider.min = 0
        slider.max = 100
        slider.value = 0
        slider.step = 5
        slider.style.width = '100%'
        slider.classList.add('flow-compare-slider')

        // TODO: Generating the diff table is disabled - requires more work
        // const footer = createHTMLElement('div', 'footer', null, null, container)
        // const diffDiv = createHTMLElement('div', 'red-ui-diff', null, null, footer)
        // diffTableCreate(diffDiv, comparison.changes)

        // scan the array flows, generate a distinct set of tabs
        const flowRenderer = container// layers[i] //.querySelector('.red-ui-workspace-chart')
        const workspace = workspaceContainer// flowRenderer.querySelector('.red-ui-workspace-chart')
        clearSavedLayout(svg)
        for (let i = 0; i < flows.length; i++) {
            // generate the SVG group layers for each flow
            const layer = i
            const svgLayer = createSVGLayer(svg, { layer, opacity: i === 0 ? 1 : 0 })
            const flowTabs = [...(getFlowTabs(flows[i]) || [])]
            for (const tab of flowTabs) {
                const order = tab.order
                const flowId = tab.id
                /** @type {FlowRendererOptions} */
                const innerOptions = {
                    ...renderOpts,
                    index: i,
                    layer,
                    svgLayer,
                    order,
                    document: doc,
                    container: flowRenderer,
                    flowId
                }
                const tabData = {
                    renderOptions: innerOptions,
                    index: i,
                    layer,
                    order,
                    svgLayer,
                    flowRenderer,
                    workspace,
                    tab
                }
                if (!tabMap.has(flowId)) {
                    tabMap.set(flowId, {})
                }
                tabMap.get(flowId)[i] = tabData
            }
        }

        // add tabs to the tabs container
        // destructuring for browser compatibility
        [...tabMap.entries()].forEach((el) => {
            const flowId = el[0]
            const layers = el[1]
            const tabOptions = {
                ...renderOpts,
                flowId,
                container: null,
                layers
            }
            addTab(tabsContainer, tabOptions, function (tabOptions) {
                const tabs = tabsContainer.querySelectorAll('.red-ui-tab')
                tabs.forEach(tab => tab.classList.remove('active'))
                // get the tab element with the data-flow-id attribute equal to the id
                const selectedTab = tabsContainer.querySelector(`[data-flow-id="${tabOptions.flowId}"]`)
                selectedTab.classList.add('active')

                // update the SVG to the rendered SVG stored in the renderings object
                const layers = Object.values(tabOptions.layers)
                const layersNotUpdated = { 0: true, 1: true }
                layers.forEach(layer => {
                    /** @type {SVGGElement} */
                    const flowLayer = layer.svgLayer
                    flowLayer.setAttribute('opacity', 0) // to do use calculated opacity from the slider
                    const renderOptions = layer.renderOptions
                    renderFlow(flows[renderOptions.index] || [], renderOptions)
                    layersNotUpdated[renderOptions.index] = false
                })
                // if one of the layers is not updated, update it now with empty data
                const anyLayerOpts = (layersNotUpdated[0] || layersNotUpdated[1])
                const emptyOpts = {
                    ...renderOpts,
                    flowId: tabOptions.flowId,
                    container: anyLayerOpts?.container || anyLayerOpts?.flowRenderer || container
                }
                if (layersNotUpdated[0]) {
                    emptyOpts.layer = 0
                    emptyOpts.svgLayer = svg.querySelector('g.flow-layer-0')
                    renderFlow(flows[0] || [], emptyOpts)
                }
                if (layersNotUpdated[1]) {
                    emptyOpts.layer = 1
                    emptyOpts.svgLayer = svg.querySelector('g.flow-layer-1')
                    renderFlow(flows[1] || [], emptyOpts)
                }
                if (hasZoom) {
                    setupZoom(svg, container)
                }
                if (hasGrid) {
                    // search children of SVG (not grandchildren) for the grid
                    /** @type {SVGGElement} */
                    let flow_gridEl = [...outerContainer.childNodes].find(el => el.tagName === 'g' && el.classList.contains('flow_grid'))
                    if (!flow_gridEl) {
                        flow_gridEl = createSvgElement('g', { class: 'flow_grid' })
                        // insert grid as the topmost child of the SVG
                        outerContainer.insertBefore(flow_gridEl, svg.firstChild)
                    }
                    if (flow_gridEl) {
                        drawSVGGrid(flow_gridEl)
                    }
                }
                updateOpacities()
            })
        })

        // add event listeners to the slider to adjust the opacity of the hidden divs
        slider.addEventListener('input', function (e) {
            updateOpacities()
        })

        // # region "Local Helper functions"
        function addTab (tabContainer, tabOptions, onClick) {
            const doc = getDocument(tabOptions.document, _this.document, container, this)
            const layers = tabOptions.layers
            for (const layer of Object.values(layers)) {
                // const container = renderOpts.compareData.map(d => d.flowContainer)
                const tab = layer.tab
                const name = tab.label
                const thisIdIdx = `red-ui-tab-${layer.index}`
                const thisId = `red-ui-tab-${tab.id}`
                // const svg = flowTab.flowRenderer.querySelector('svg')
                let tabEl = tabContainer.querySelector(`.${thisId}`)

                if (!tabEl) {
                    tabEl = doc.createElement('div')
                    tabContainer.appendChild(tabEl)
                    tabEl.classList.add('red-ui-tab')
                    tabEl.classList.add(thisIdIdx)
                    tabEl.classList.add(thisId)
                    tabEl.classList.add('red-ui-tab-' + layers.type)
                    // add the as a data attribute
                    tabEl.setAttribute('data-flow-id', tab.id)
                }

                let tabLabel = tabEl.querySelector(`.red-ui-tab-label-${layer.index}`)
                if (!tabLabel) {
                    tabLabel = doc.createElement('div')
                    tabLabel.classList.add(`red-ui-tab-label-${layer.index}`)
                }
                tabLabel.classList.add('red-ui-tab-label')
                tabLabel.setAttribute('data-layer', layer.index)
                tabLabel.style.opacity = 0 // will update once all are rendered
                // tabLabel.style.position = 'absolute'
                // tabLabel.style.top = '0'
                // tabLabel.style.left = '0'
                tabEl.appendChild(tabLabel)

                if (tab.disabled) {
                    tabLabel.classList.add('disabled')
                    const img = doc.createElement('i')
                    img.classList.add('red-ui-tab-disabled-icon')
                    tabLabel.appendChild(img)
                } else if (tab.type === 'subflow') {
                    // <i class="red-ui-tab-icon" style="mask-image: url(red/images/subflow_tab.svg);"></i>
                    const img = doc.createElement('i')
                    img.classList.add('red-ui-tab-subflow-icon')
                    tabLabel.appendChild(img)
                }
                tabLabel.title = name
                const nameSpan = doc.createElement('span')
                nameSpan.textContent = name
                tabLabel.appendChild(nameSpan)
                tabEl.onclick = function (event) {
                    saveLayout(svg, tabOptions, tabOptions.flowId)
                    onClick(tabOptions)
                    restoreLayout(svg, tabOptions, tab.id)
                }
            }
        }
        let nodeBlinkTimer = null
        let tabBlinkTimer = null
        function clearHighlight () {
            clearTimeout(nodeBlinkTimer)
            clearTimeout(tabBlinkTimer)
            const glowingTabs = tabsContainer.querySelectorAll('.red-ui-tab')
            glowingTabs.forEach(tab => tab.classList.remove('tab-glow'))
            const glowingNodes = svg.querySelectorAll('g[data-node-id]')
            glowingNodes.forEach(node => {
                node.style.filter = ''
                // Also clear glow from group rect children
                const rect = node.querySelector('rect')
                if (rect) rect.style.filter = ''
            })
        }
        function highlightChangeItem (layerNo = -1, changeItem) {
            // console.log("highlightChangeItem", layerNo, changeItem)
            clearHighlight()

            const currentTabEl = tabsContainer.querySelector('.red-ui-tab.active')
            const currentTabId = currentTabEl.getAttribute('data-flow-id')
            let selectedTabId = changeItem.tab
            if (changeItem.diffType === 'moved') {
                if (layerNo === -1) {
                    layerNo = changeItem.v1
                } else if (layerNo === 0) {
                    selectedTabId = changeItem.value1 // the new z value is where it moved to
                } else if (layerNo === 1) {
                    selectedTabId = changeItem.value2 // the new z value is where it moved to
                }
            }
            if (changeItem.diffType === 'added' && layerNo === -1) {
                layerNo = 1 // added items are always in the second layer
            } else if (changeItem.diffType === 'deleted' && layerNo === -1) {
                layerNo = 0 // deleted items still in the first layer
            } else if (layerNo === -1) {
                layerNo = 0 // default to the first layer
            }

            const selectedTabEl = tabsContainer.querySelector(`.red-ui-tab[data-flow-id="${selectedTabId}"]`)
            // if the selected tab is not the tab of the change, select the tab
            const tabPropChanged = changeItem.item === 'tab' && changeItem.diffType === 'changed'
            if (tabPropChanged || selectedTabId !== currentTabId) {
                if (selectedTabEl) {
                    selectedTabEl.click()
                    selectedTabEl.classList.add('tab-glow')
                    if (!persistentHighlight) {
                        tabBlinkTimer = setTimeout(() => {
                            selectedTabEl.classList.remove('tab-glow')
                        }, 10000)
                    }
                }
            }

            if (parseInt(slider.value) < 10 || parseInt(slider.value) > 90) {
                // calculate ideal slider value for the layerNo (to make it more visible (75%))
                const sliderValue = layerNo === 0 ? 10 : 90;
                // change the slider value gradually
                (async function () {
                    let currentValue = parseInt(slider.value)
                    const increment = sliderValue > currentValue ? 1 : -1
                    while (currentValue !== sliderValue) {
                        currentValue += increment
                        slider.value = currentValue
                        // trigger the input event
                        const event = new Event('input', { bubbles: true })
                        slider.dispatchEvent(event)
                        await new Promise(resolve => setTimeout(resolve, 10))
                    }
                })()
            }

            const node = {
                id: changeItem.item,
                z: changeItem.tab
            }
            const nodeId = node.id
            // select node by g.flow-layer-0 > g.flow_nodes > data-node-id="8abe21f57db87496"
            const layer1Node = svg.querySelector(`g.flow-layer-${0} g[data-node-id="${nodeId}"]`)
            const layer2Node = svg.querySelector(`g.flow-layer-${1} g[data-node-id="${nodeId}"]`)

            if (!layer1Node && !layer2Node) {
                return
            }

            // scroll the svg element into view by adjusting the parent div scroll & highlight the node(s)
            (layer1Node || layer2Node).scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' })
            // For group nodes, apply the glow to the <rect> child only so the
            // label text remains readable. Regular nodes get the filter on the
            // whole <g> as before.
            const glowTarget = (el) => {
                if (!el) return null
                if (el.closest('.flow_group_select')) return el.querySelector('rect') || el
                return el
            }
            const glow1 = glowTarget(layer1Node)
            const glow2 = glowTarget(layer2Node)
            if (glow1) {
                glow1.style.filter = 'url(#node-glow)'
            }
            if (glow2) {
                glow2.style.filter = 'url(#node-glow)'
            }
            if (!persistentHighlight) {
                nodeBlinkTimer = setTimeout(() => {
                    try {
                        if (glow1) { glow1.style.filter = '' }
                        if (glow2) { glow2.style.filter = '' }
                    } catch (e) { }
                }, 10000)
            }
        }

        function updateOpacities () {
            // NOTE: Currently, the number of flows supported is 2. therefore the algorithm is simply 1-(sliderValue/100) and (sliderValue/100)
            const sliderValue = parseInt(slider.value)
            const opacities = [1 - (sliderValue / 100), (sliderValue / 100)]
            // update the opacity on the layers
            opacities.forEach((opacity, index) => {
                // tweak opacities to make them a little more visible
                opacity = opacity > 0.05 ? clamp(opacity + 0.15, 0, 1) : opacity
                const layer = getFlowLayer(svg, index)
                layer?.setAttribute('opacity', opacity)
            })
            // update opacity on tab label-x also
            const tabLabels = tabsContainer.querySelectorAll('.red-ui-tab-label')
            tabLabels.forEach((label, layer) => {
                let idx = parseInt(label.getAttribute('data-layer'))
                if (isNaN(idx) || idx < 0 || idx >= flows.length) { idx = 0 }
                label.style.opacity = opacities[idx] || 0
            })
        }
        // # endregion

        // simulate first tab click
        const firstTab = tabsContainer.querySelector('.red-ui-tab')
        if (firstTab) {
            firstTab.click()
        }

        if (tabMap.size > 0) {
            container.classList.add('has-tabs') // tabs affect the available space for the flow SVG
        } else {
            container.classList.remove('has-tabs')
        }
        const hasScrollBars = hasScrollbars(svg.parentElement)
        if (hasScrollBars.hasHorizontalScrollbar || hasScrollBars.hasVerticalScrollbar) {
            container.classList.add('has-scrollbars')
        } else {
            container.classList.remove('has-scrollbars')
        }
        return comparison
    }

    /**
     * Render a set of flows
     * @param {Flows} flows - The flows to render
     * @param {FlowRendererOptions} renderOpts - The options for rendering the flows
    */
    function renderFlows (flows, renderOpts) {
        flows = normaliseFlow(flows)
        renderOpts = normaliseOptions(renderOpts)

        // SETUP
        /** @type {Document} */
        const doc = getDocument(renderOpts.document, _this.document, renderOpts.container, this)
        /** @type {HTMLElement} */
        const container = renderOpts.container

        // remove all elements from the container
        while (container.firstChild) {
            container.removeChild(container.firstChild)
        }

        // setup the tabs container
        const tabContainer = doc.createElement('div')
        tabContainer.classList.add('red-ui-tabs')
        container.appendChild(tabContainer)

        // setup the scrollable div container for the svg element
        const workspaceContainer = createWorkspaceContainer(container)
        createSourceContainer(container, flows)

        const viewSourceControls = createSourceControls(container)
        viewSourceControls.viewSource.onclick = function (e) {
            toggleSourceView(e, flows)
        }

        const copyControls = createCopyControls(container)
        copyControls.copy.onclick = function (e) {
            copyToClipboard(e, flows)
        }
        copyControls.download.onclick = function (e) {
            download(e, flows, 'application/json', 'flows.json')
        }

        // generate the SVG element
        const svg = createDefaultSVG(workspaceContainer)
        resetSVG(svg)
        clearSavedLayout(svg)

        container.classList.add(renderOpts.scope)

        // tab helper functions
        const openTab = function (id) {
            const tabs = tabContainer.querySelectorAll('.red-ui-tab')
            tabs.forEach(tab => tab.classList.remove('active'))
            // get the tab element with the data-flow-id attribute equal to the id
            const selectedTab = tabContainer.querySelector(`[data-flow-id="${id}"]`)
            selectedTab.classList.add('active')
            renderOpts.flowId = id
            return renderFlow(flows, renderOpts)
        }

        // add styles
        addStyle(doc, renderOpts.scope)

        // delete any existing tabs
        const tabEls = container.querySelectorAll('.red-ui-tab')
        if (tabEls) {
            tabEls.forEach(tab => tab.remove())
        }

        // create tabs for each flow
        const tabs = getFlowTabs(flows)
        tabs.forEach((tab, index) => {
            addTab(tabContainer, tab, index, renderOpts, openTab)
        })

        if (tabs.length) {
            container.classList.add('has-tabs') // tabs affect the available space for the flow SVG
        } else {
            container.classList.remove('has-tabs')
        }

        // use renderOpts.flowId (or find a suitable first tab)
        if (!renderOpts.flowId) {
            // find first tab with .type === 'tab'
            const firstTab = tabs.find(tab => tab.type === 'tab')
            const firstSubflow = tabs.find(tab => tab.type === 'subflow')
            renderOpts.flowId = firstTab ? firstTab.id : firstSubflow ? firstSubflow.id : null
        }
        let renderResult = null
        if (tabs.length) {
            // select the tab (causes the flow to be rendered)
            renderResult = openTab(renderOpts.flowId, renderOpts)
        } else {
            // no tabs to render
            renderResult = renderFlow(flows, renderOpts)
        }

        saveLayout(svg, renderOpts, renderOpts.flowId)

        renderResult = renderResult || {}
        renderResult.tabs = tabs
        renderResult.flowId = renderOpts.flowId
        renderResult.css = renderResult.css || getCSS(renderOpts.scope)

        return renderResult
    }

    /**
     * Render a single flow tab
     * @param {Flows} flow - The flow to render
     * @param {FlowRendererOptions} renderOpts - The options for rendering the flows
    */
    function renderFlow (flow, renderOpts) {
        flow = normaliseFlow(flow)
        renderOpts = normaliseOptions(renderOpts)

        const container = renderOpts.container
        renderOpts = renderOpts || {}
        const nodes = {}
        const subflows = {}
        const flow_group_select = {}
        const subFlowInsOutsStatusNodes = {}
        const nodeIdsThatReceiveInput = {}
        const flowId = renderOpts.flowId
        const junctionColor = getNodeColor('junction')
        let tabDisabled = false

        const tabs = getFlowTabs(flow)
        const tab = tabs.find(tab => tab.id === flowId)
        if (tab && tab.type === 'tab') {
            tabDisabled = tab.disabled
        }

        /** @type {SVGSVGElement} */
        let svg = container && container.querySelector('svg')
        svg = svg || createDefaultSVG(container)
        resetSVG(svg, renderOpts.layer)

        /** @type {SVGGElement} */
        const flow_gridEl = (renderOpts.svgLayer || svg).querySelector('.flow_grid')
        if (renderOpts.gridLines && flow_gridEl) {
            drawSVGGrid(flow_gridEl)
        }

        /*  this is used to define which nodes get input decoration, this is not clear from the json data so
         *  we make a guessimate which nodes have inputs by the wiring within the flow
        */
        flow.forEach(function (obj) {
            if (obj.type === 'subflow') {
                /* prefix subflow since this is the type of the node that uses this subflow - makes lookup simpler */
                subflows['subflow:' + obj.id] = obj
                for (let idx = 0; idx < obj.in.length; idx++) {
                    for (let wdx = 0; wdx < obj.in[idx].wires.length; wdx++) {
                        nodeIdsThatReceiveInput[obj.in[idx].wires[wdx].id] = true
                    }
                }
            }

            if (obj.wires && obj.wires.length > 0) {
                obj.wires.forEach(function (aryWires) {
                    aryWires.forEach(function (ndeId) { nodeIdsThatReceiveInput[ndeId] = true })
                })
            }
        })

        /*
        * Rendering nodes.
        */

        /** @type {SVGGElement} */
        const flow_nodesEl = (renderOpts.svgLayer || svg).querySelector('.flow_nodes')

        /*
        * Important lesson: never assume that (x,y) means top-left corner ... in the case of the flows.json, (x,y) is the midpoint of the node.
        * For the sack of sanity, compute the top-left corner (x,y) and add it to the node. We also add the bounding-box so we have the width.
        */
        flow.forEach(function (obj) {
            if (obj.z === flowId || obj.id === flowId /* this is a subflow or tab */) {
                // get node dimensions
                const dimensions = getNodeDimensions(obj)
                /** flag to indicate node should be full size or collapsed */
                const showLabel = showsLabel(obj)
                /** flag to indicate node labels should be hidden (but node size rendered as it would be with a label */
                const hideLabels = !renderOpts.labels

                // get node color
                const clr = getNodeColor(obj.type)

                switch (obj.type) {
                case 'tab':
                case 'ui_spacer':
                case 'ui-spacer':
                    // ignore tabs and spacers
                    break
                case 'group':
                    /* groups are handled later since we need all bounding boxes for all nodes contained in a group */
                    flow_group_select[obj.id] = obj
                    break

                case 'subflow': {
                    /* the type of the node that represents a subflow is subflow:XXXX while the subflow has type 'subflow'. So this occurs if
                            the flowId is that of a subflow. The obj.id == flowId and its type is 'subflow' and here we are.
                          */
                    subFlowInsOutsStatusNodes[obj.id] = { ...obj }

                    /* input connectors */
                    for (let idx = 0; idx < subFlowInsOutsStatusNodes[obj.id].in.length; idx++) {
                        const inObj = subFlowInsOutsStatusNodes[obj.id].in[idx]
                        // var grpId = "grp" + Math.random().toString().substring(2);
                        // const grpObj = createSvgElement('g', { id: grpId });
                        const grpObj = createSvgElement('g', { class: 'in-connector' })

                        flow_nodesEl.appendChild(grpObj)

                        grpObj.appendChild(createSvgElement('rect', {
                            ...clr,
                            ...dimensions,
                            rx: 8,
                            ry: 8,
                            x: -dimensions.width / 2,
                            y: -dimensions.height / 2,
                            'stroke-width': 1
                        }))

                        grpObj.setAttribute('transform', `translate(${inObj.x}, ${inObj.y})`)
                        inObj.bbox = grpObj.getBBox()
                        inObj.bbox.x = inObj.x - dimensions.width / 2
                        inObj.bbox.y = inObj.y - dimensions.height / 2

                        /* add output decoration after computing the bounding box - the decoration extends the bounding box */
                        grpObj.appendChild(createSvgElement('rect', {
                            ...clr,
                            ...portDimensions,
                            ...portRadius,
                            class: 'red-ui-flow-port',
                            transform: 'translate(15, -5)'
                        }))

                        const textElem = createSvgElement('text', {
                            y: 0,
                            x: -2,
                            class: 'subflow-node-text-label'
                        })
                        textElem.textContent = 'input'
                        grpObj.appendChild(textElem)
                    }

                    /* output connectors */
                    for (let idx = 0; idx < subFlowInsOutsStatusNodes[obj.id].out.length; idx++) {
                        const outObj = subFlowInsOutsStatusNodes[obj.id].out[idx]
                        const grpObj = createSvgElement('g', { class: 'out-connector' })
                        flow_nodesEl.appendChild(grpObj)

                        grpObj.appendChild(createSvgElement('rect', {
                            ...clr,
                            ...dimensions,
                            rx: 8,
                            ry: 8,
                            x: -dimensions.width / 2,
                            y: -dimensions.height / 2,
                            'stroke-width': 1
                        }))

                        grpObj.setAttribute('transform', `translate(${outObj.x}, ${outObj.y})`)
                        outObj.bbox = grpObj.getBBox()
                        outObj.bbox.x = outObj.x - dimensions.width / 2
                        outObj.bbox.y = outObj.y - dimensions.height / 2

                        /* add output decoration after computing the bounding box - the decoration extends the bounding box */
                        grpObj.appendChild(createSvgElement('rect', {
                            ...clr,
                            ...portDimensions,
                            ...portRadius,
                            class: 'red-ui-flow-port-input',
                            transform: 'translate(-25, -5)'
                        }))

                        /* text that goes "output\n(idx+1)\n" i.e. two lines */
                        const textElem1 = createSvgElement('text', {
                            y: -10,
                            x: 0,
                            class: 'subflow-node-text-label'
                        })
                        textElem1.textContent = 'output'
                        grpObj.appendChild(textElem1)

                        const textElem2 = createSvgElement('text', {
                            y: 8,
                            x: 0,
                            class: 'subflow-node-text-label-number'
                        })
                        textElem2.textContent = '' + (idx + 1)
                        grpObj.appendChild(textElem2)
                    }

                    /* status connectors */
                    if (subFlowInsOutsStatusNodes[obj.id].status) {
                        const outObj = subFlowInsOutsStatusNodes[obj.id].status
                        const grpObj = createSvgElement('g', { class: 'status-connector' })
                        flow_nodesEl.appendChild(grpObj)

                        grpObj.appendChild(createSvgElement('rect', {
                            ...clr,
                            ...dimensions,
                            rx: 8,
                            ry: 8,
                            x: -dimensions.width / 2,
                            y: -dimensions.height / 2,
                            'stroke-width': 1
                        }))

                        grpObj.setAttribute('transform', `translate(${outObj.x}, ${outObj.y})`)
                        outObj.bbox = grpObj.getBBox()
                        outObj.bbox.x = outObj.x - dimensions.width / 2
                        outObj.bbox.y = outObj.y - dimensions.height / 2

                        /* add output decoration after computing the bounding box - the decoration extends the bounding box */
                        grpObj.appendChild(createSvgElement('path', {
                            ...clr,
                            ...portDimensions,
                            ...portRadius,
                            class: 'red-ui-flow-port-input',
                            transform: 'translate(-25, -5)'
                        }))

                        const textElem = createSvgElement('text', {
                            y: 0,
                            x: 2,
                            class: 'subflow-node-text-label'
                        })
                        textElem.textContent = 'status'
                        grpObj.appendChild(textElem)
                    }

                    break
                }
                case 'junction': {
                    const grpObj = createSvgElement('g', { 'data-node-id': obj.id, class: 'junction' })
                    flow_nodesEl.appendChild(grpObj)

                    grpObj.appendChild(createSvgElement('rect', {
                        ...clr,
                        ...dimensions,
                        rx: 3,
                        ry: 3,
                        x: -5,
                        y: -5,
                        'stroke-width': 1
                    }))

                    grpObj.setAttribute('transform', `translate(${obj.x}, ${obj.y})`)

                    obj.bbox = grpObj.getBBox()
                    obj.bbox.x = obj.x
                    obj.bbox.y = obj.y
                    obj.bbox.width = 0
                    obj.bbox.height = 0
                    break
                }
                default: {
                    /* the type of the node that represents a subflow is subflow:XXXX while the subflow has type 'subflow' */
                    const lblFunct = (labelByFunct[obj.type] || labelByFunct._default)
                    const subflowObj = subflows[obj.type] || {}
                    const textLabels = getLabelParts(lblFunct(obj, subflowObj, flow), 'node-text-label')

                    // add text group
                    let grpText

                    if (showLabel) {
                        grpText = createSvgElement('g', { transform: 'translate(38,' + (textLabels.lines.length > 1 ? 18 : 16) + ')' })
                        let ypos = 0

                        textLabels.lines.forEach(function (lne) {
                            const textElem = createSvgElement('text', {
                                y: ypos,
                                class: 'node-text-label'
                            })
                            textElem.textContent = lne
                            grpText.appendChild(textElem)
                            ypos += 20
                        })
                    }

                    // construct main outer group of the node
                    const grpObj = createSvgElement('g', { 'data-node-id': obj.id, class: 'node' })
                    flow_nodesEl.appendChild(grpObj)

                    if (showLabel && grpText) {
                        grpObj.appendChild(grpText)
                    }

                    const txtBBox = showLabel ? grpText?.getBBox() : { width: 0, height: 0 }
                    const txtWidth = txtBBox.width
                    const txtHeight = txtBBox.height + 13.5
                    const _rectWidth = showLabel ? (dimensions.width > txtWidth ? dimensions.width : txtWidth) : dimensions.width
                    const _rectHeight = showLabel ? (dimensions.height > txtHeight ? dimensions.height : txtHeight) : dimensions.height

                    // width logic from Node-RED
                    const nn = { x: obj.x, y: obj.y, w: _rectWidth, h: _rectHeight, outputs: (obj.wires || []).length }
                    const hasInput = !!nodeIdsThatReceiveInput[obj.id]
                    try {
                        if (!showLabel) {
                            nn.w = node_height
                            nn.h = Math.max(node_height, (nn.outputs || 0) * 15)
                        } else {
                            nn.w = Math.max(node_width, 20 * (Math.ceil((textLabels.width + 48 + (hasInput ? 7 : 0)) / 20)))
                            nn.h = Math.max(6 + 24 * textLabels.lines.length, (nn.outputs || 0) * 15, 30)
                        }
                    } catch (err) {
                    }

                    if (nn.outputs > 2) {
                        /* move the text block into the middle */
                        if (showLabel && grpText) {
                            if (nn.h > txtHeight) {
                                const offsetHeight = (nn.h - txtHeight) / 2
                                grpText.setAttributeNS(null, 'transform', 'translate(38,' + ((textLabels.lines.length > 1 ? 16 : 14) + offsetHeight) + ')')
                            }
                        }
                    }
                    if (hideLabels && grpText) {
                        grpText.style.display = 'none'
                    }
                    // main rect of node
                    grpObj.prepend(createSvgElement('rect', {
                        ...clr,
                        rx: 5,
                        ry: 5,
                        fill: subflowObj.color || clr.fill,
                        width: nn.w,
                        height: nn.h,
                        class: 'node ' + (' node-' + obj.id)
                    }))

                    // image overlay rect
                    grpObj.appendChild(createSvgElement('path', {
                        d: 'M5 0 h25 v' + nn.h + ' h-25 a 5 5 0 0 1 -5 -5  v-' + (nn.h - 10) + ' a 5 5 0 0 1 5 -5',
                        fill: 'rgb(0,0,0)',
                        'fill-opacity': 0.05,
                        stroke: 'none'
                    }))
                    // border line separating image and text
                    if (showLabel) {
                        grpObj.appendChild(createSvgElement('path', {
                            d: 'M 29.5 0.5 l 0 ' + (nn.h - 1),
                            fill: 'none',
                            stroke: 'rgb(0,0,0)',
                            'stroke-opacity': 0.1,
                            'stroke-width': '1px'
                        }))
                    }

                    const offsets = RED.view.tools.calculateGridSnapOffsets(nn)
                    const positionX = obj.x - (nn.w / 2) - offsets.x
                    const positionY = obj.y - (nn.h / 2) - offsets.y
                    grpObj.setAttribute('transform', `translate(${positionX}, ${positionY})`)
                    obj.bbox = grpObj.getBBox()
                    obj.bbox.x = positionX
                    obj.bbox.y = positionY

                    /* Add image - if requested - by type - some types have no image */
                    if (renderOpts.images) {
                        const imgBaseOpts = {
                            x: 0,
                            y: Math.max(nn.h / 2 - 15, 0),
                            width: 30,
                            height: 30
                        }
                        const img = getNodeImage(obj.type)
                        if (img) {
                            grpObj.appendChild(createSvgElement('image', {
                                href: img,
                                ...imgBaseOpts
                            }))
                        } else {
                            if (obj.type.startsWith('subflow:')) {
                                const hrefContent = (subflowObj.icon &&
                                        imageNameToContent[subflowObj.icon]) || imageNameToContent['subflow.svg']

                                grpObj.appendChild(createSvgElement('image', { href: hrefContent, ...imgBaseOpts }))
                            }
                        }
                    }

                    /* add output decoration after computing the bounding box - the decoration extends the bounding box otherwise */
                    if ((subflowObj.in && subflowObj.in.length > 0) || nodeIdsThatReceiveInput[obj.id]) {
                        if (renderOpts.arrows) {
                            grpObj.appendChild(createSvgElement('path', {
                                ...junctionColor,
                                transform: 'translate(-3,' + ((obj.bbox.height / 2) - 5) + ')',
                                d: (renderOpts.arrows ? 'M 0,10 9,5 0,0 Z' : 'M -1,9.5 8,9.5 8,0.5 -1,0.5 Z'),
                                class: 'red-ui-flow-port-input input-arrows',
                                'stroke-linecap': 'round',
                                'stroke-linejoin': 'round'
                            }))
                        } else {
                            grpObj.appendChild(createSvgElement('rect', {
                                ...junctionColor,
                                transform: 'translate(-5,' + ((obj.bbox.height / 2) - 5) + ')',
                                ...portDimensions,
                                ...portRadius,
                                class: 'red-ui-flow-port-input'
                            }))
                        }
                    }

                    const outDecoBaseAttrs = {
                        ...junctionColor,
                        ...portDimensions,
                        ...portRadius,
                        class: 'red-ui-flow-port'
                    }
                    if (obj.wires && Array.isArray(obj.wires)) {
                        const initFactor = (obj.wires.length === 1 ? ((obj.bbox.height / 2) - 5) : ((obj.wires.length % 2 === 0) ? 3.5 : 4.5))
                        for (let idx = 0; idx < obj.wires.length; idx++) {
                            grpObj.appendChild(createSvgElement('rect', {
                                transform: 'translate(' + (obj.bbox.width - 4) + ',' + (initFactor + (portSpacing * idx)) + ')',
                                ...outDecoBaseAttrs
                            }))
                        }
                    }
                    if (obj.d || tabDisabled) {
                        grpObj.setAttribute('class', 'node-disabled')
                    }

                    break
                }
                }
                /* since the obj is altered, from here on end, we will be using the altered version of the node */
                nodes[obj.id] = obj
            }
        })

        /*
        * Rendering groups.
        *
        * since groups can contain other groups, we have to loop through this until all groups have
        * been placed
        */

        const flow_group_selectEl = (renderOpts.svgLayer || svg).querySelector('.flow_group_select')

        const doneGroups = []
        const todoGroups = []
        let biscuitBreaker = 50 /* absolute maximum number of enclosure levels */

        for (const grpId in flow_group_select) {
            todoGroups.push(grpId)
        }

        // There is also another way of doing this and that is to check for the 'g' attribute on a group
        // object. The 'g' attribute is set if the group is contained within another group and the 'g' is the
        // id of the other group - but moving up this chain, one gets to the very top group and knows which
        // groups need to be drawn to have the size of the top level group. But that is the same as this
        // except all groups are drawn, i.e., if there are two groups within one group, going from the first
        // group up the tree won't give us the second group contained within the enclosing group.
        while (doneGroups.length !== todoGroups.length && biscuitBreaker > 0) {
            biscuitBreaker -= 1

            for (const grpId in flow_group_select) {
                if (doneGroups.indexOf(grpId) > -1) { continue }

                const grpObj = flow_group_select[grpId]

                /* create a very back-of-a-paper-napkin estimate of the height and width (laziness)
                  * Could use something like d3.js for doing this automagically, but limit the number
                  * of dependencies for this code - ideally no jQuery either.
                ***/

                let width = 0; let height = 0; let oneWasMissing = false

                grpObj.nodes.forEach(function (ndeId) {
                    const bbox = (nodes[ndeId] || {}).bbox
                    if (bbox) {
                        width = Math.max(width, (bbox.x - grpObj.x) + bbox.width)
                        height = Math.max(height, (bbox.y - grpObj.y) + bbox.height)
                    } else {
                        oneWasMissing = true
                    }
                })

                // Handle groups of groups of groups - i.e. if a group has been defined yet (i.e. has no
                // bounding box) then continue with the next group. Each group is only created if all its
                // nodes that it contains have been defined.
                if (oneWasMissing) { continue }

                const grpSvgObj = createSvgElement('g', { 'data-node-id': grpId })

                grpSvgObj.setAttribute('transform', `translate(${grpObj.x}, ${grpObj.y})`)

                grpSvgObj.appendChild(createSvgElement('rect', {
                    rx: 5,
                    ry: 5,
                    width: grpObj.w,
                    height: grpObj.h,
                    fill: 'none',
                    'fill-opacity': 0,
                    'stroke-width': 2,
                    stroke: 'grey',
                    class: 'group-' + grpObj.id,
                    ...grpObj.style
                }))

                flow_group_selectEl.prepend(grpSvgObj)

                const obj = nodes[grpId]
                obj.bbox = grpSvgObj.getBBox()
                obj.bbox.x = grpObj.x
                obj.bbox.y = grpObj.y

                const labelGrp = createSvgElement('g', {})
                grpSvgObj.appendChild(labelGrp)

                /* this is taken from
                  * https://github.com/node-red/node-red/blob/7e9042e9f713eec981adeb8ff6af226a40efb5af/packages/node_modules/%40node-red/editor-client/src/js/ui/view.js#L5555
                */
                if (grpObj.style.label && grpObj.name) {
                    const labelPos = grpObj.style['label-position'] || 'nw'
                    const labels = getLabelParts(grpObj.name, 'group-text-label')

                    let labelX = 0
                    let labelY = 0
                    let labelAnchor = 'start'

                    if (labelPos[0] === 'n') {
                        labelY = 0 + 15 // Allow for font-height
                    } else {
                        labelY = obj.bbox.height - 5 - (labels.lines.length - 1) * 16
                    }
                    if (labelPos[1] === 'w') {
                        labelX = 5
                        labelAnchor = 'start'
                    } else if (labelPos[1] === 'e') {
                        labelX = obj.bbox.width - 5
                        labelAnchor = 'end'
                    } else {
                        labelX = obj.bbox.width / 2
                        labelAnchor = 'middle'
                    }

                    labelGrp.setAttribute('transform', `translate(${labelX}, ${labelY})`)
                    labelGrp.setAttribute('text-anchor', labelAnchor)
                    if (labels) {
                        let ypos = 0
                        labels.lines.forEach(function (name) {
                            const tspan = createSvgElement('text', {
                                class: 'group-text-label',
                                x: 0,
                                y: ypos,
                                fill: grpObj.style.color || 'grey'
                            })
                            tspan.textContent = name
                            labelGrp.appendChild(tspan)
                            ypos += 16
                        })
                    }
                }

                doneGroups.push(grpId)
            }
        }

        /*
          * Rendering the wires between nodes
          */
        const flow_wiresEl = (renderOpts.svgLayer || svg).querySelector('.flow_wires')

        const linkOutNodes = []

        /* rendering subflow? then the subflow hash will be filled */
        const subFlowIds = Object.keys(subFlowInsOutsStatusNodes)
        for (let idx = 0; idx < subFlowIds.length; idx++) {
            const sfObj = subFlowInsOutsStatusNodes[subFlowIds[idx]]

            for (let jdx = 0; jdx < sfObj.in.length; jdx++) {
                const inObj = sfObj.in[jdx]

                for (let wdx = 0; wdx < inObj.wires.length; wdx++) {
                    const otherNode = nodes[inObj.wires[wdx].id]
                    if (!otherNode) { continue }
                    const startX = inObj.bbox.x + inObj.bbox.width
                    const startY = inObj.bbox.y + inObj.bbox.height / 2
                    const endX = otherNode.bbox.x
                    const endY = otherNode.bbox.y + otherNode.bbox.height / 2

                    flow_wiresEl.appendChild(createSvgElement('path', {
                        d: generateLinkPath(startX, startY, endX, endY, 1),
                        class: 'link ' + (otherNode.d || tabDisabled ? 'link-disabled' : '') + (' link-from-' + sfObj.id + '-to-' + otherNode.id)
                    }))
                }
            }

            if (sfObj.status) { sfObj.out.push(sfObj.status) }
            for (let jdx = 0; jdx < sfObj.out.length; jdx++) {
                const outObj = sfObj.out[jdx]

                for (let wdx = 0; wdx < outObj.wires.length; wdx++) {
                    const otherNode = nodes[outObj.wires[wdx].id]
                    if (!otherNode) { continue }
                    const initFactor = (otherNode.wires.length === 1 ? ((otherNode.bbox.height / 2)) : ((otherNode.wires.length % 2 === 0) ? 3.5 : 4.5) + 5)

                    const startX = otherNode.bbox.x + otherNode.bbox.width
                    const startY = otherNode.bbox.y + (initFactor + (portSpacing * outObj.wires[wdx].port))
                    const endX = outObj.bbox.x
                    const endY = outObj.bbox.y + outObj.bbox.height / 2

                    flow_wiresEl.appendChild(createSvgElement('path', {
                        d: generateLinkPath(startX, startY, endX, endY, 1),
                        class: 'link ' + (otherNode.d || tabDisabled ? 'link-disabled' : '') + (' link-from-' + sfObj.id + '-to-' + otherNode.id)
                    }))
                }
            }
        }

        for (const ndeId in nodes) {
            const nde = nodes[ndeId]
            if (nde.type === 'link out') { linkOutNodes.push(nde) }
            if ((nde.wires || []).length === 0) { continue }

            const initFactor = (nde.wires.length === 1 ? ((nde.bbox.height / 2)) : ((nde.wires.length % 2 === 0) ? 3.5 : 4.5) + 5)
            let wireCnt = 0
            nde.wires.forEach(function (wires) {
                wires.forEach(function (otherNodeId) {
                    const otherNode = nodes[otherNodeId]

                    if (otherNode) {
                        const startX = nde.bbox.x + nde.bbox.width
                        const startY = nde.bbox.y + (initFactor + (portSpacing * wireCnt))
                        const endX = otherNode.bbox.x
                        const endY = otherNode.bbox.y + otherNode.bbox.height / 2

                        flow_wiresEl.appendChild(createSvgElement('path', {
                            d: generateLinkPath(startX, startY, endX, endY, 1),
                            class: 'link ' + (otherNode.d || nde.d || tabDisabled ? 'link-disabled' : '') + (' link-from-' + nde.id + '-to-' + otherNode.id)
                        }))
                    }
                })
                wireCnt++
            })
        }

        /* draw the links between link nodes, i.e. link-in and link-out nodes */
        if (renderOpts.linkLines) {
            linkOutNodes.forEach(function (nde) {
                nde.links.forEach(function (ndeId) {
                    const otherNode = nodes[ndeId]

                    if (otherNode) {
                        const startX = nde.bbox.x + nde.bbox.width
                        const startY = nde.bbox.y + nde.bbox.height / 2
                        const endX = otherNode.bbox.x
                        const endY = otherNode.bbox.y + otherNode.bbox.height / 2

                        flow_wiresEl.appendChild(createSvgElement('path', {
                            d: generateLinkPath(startX, startY, endX, endY, 1),
                            'stroke-dasharray': '25,4',
                            class: 'link ' + (otherNode.d || nde.d || tabDisabled ? 'link-disabled' : '') + (' link-from-' + nde.id + '-to-' + otherNode.id)
                        }))

                        flow_wiresEl.appendChild(createSvgElement('circle', {
                            cy: startY,
                            cx: startX + 6.5,
                            r: 5,
                            stroke: 'rgb(170, 170, 170)',
                            'stroke-width': 1,
                            fill: 'rgb(238, 238, 238)',
                            class: (otherNode.d || nde.d || tabDisabled ? 'link-disabled' : '') + (' link-from-' + nde.id + '-to-' + otherNode.id)
                        }))

                        flow_wiresEl.appendChild(createSvgElement('circle', {
                            cy: endY,
                            cx: endX - 6.5,
                            r: 5,
                            stroke: 'rgb(170, 170, 170)',
                            'stroke-width': 1,
                            fill: 'rgb(238, 238, 238)',
                            class: (otherNode.d || nde.d || tabDisabled ? 'link-disabled' : '') + (' link-from-' + nde.id + '-to-' + otherNode.id)
                        }))
                    }
                })
            })
        }

        // add a tooltip of the node type to each node
        // This is useful for identifying unknown node types that currently appear as white nodes
        flow_nodesEl.querySelectorAll('.node').forEach(function (node) {
            const nodeId = node.getAttribute('data-node-id')
            const nde = nodes[nodeId]
            if (nde) {
                const type = nde.type
                const subflowObj = subflows[type] || {}
                const tooltip = subflowObj.label || type
                const titleEl = createSvgElement('title')
                titleEl.textContent = tooltip
                node.appendChild(titleEl)
            }
        })

        /* finally remove our changes to the objects in the flowData array */
        flow.forEach(function (obj) { delete obj.bbox })

        const hasScrollBars = hasScrollbars(svg.parentElement)
        if (hasScrollBars.hasHorizontalScrollbar || hasScrollBars.hasVerticalScrollbar) {
            container.classList.add('has-scrollbars')
        } else {
            container.classList.remove('has-scrollbars')
        }

        if (renderOpts.zoom) {
            setupZoom(svg, renderOpts.container)
        }

        const computedAutoScaleAndScroll = autoLayout(svg, flow, renderOpts)

        const result = {
            svg: svg.innerHTML,
            flowId: renderOpts.flowId,
            css: getCSS(renderOpts.scope),
            autoScaleAndScroll: computedAutoScaleAndScroll
        }

        return result
    }

    // #endregion

    return {
        compare,
        renderFlows,
        renderFlow,
        normaliseOptions,
        getStyles: getCSS
    }
}

if (typeof module === 'object' && module.exports) {
    module.exports = FlowRenderer
} else if (typeof window === 'object') {
    window.FlowRenderer = FlowRenderer
} else {
    global.FlowRenderer = FlowRenderer
}

export default FlowRenderer
