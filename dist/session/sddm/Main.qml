import QtQuick 2.15
import SddmComponents 2.0

Rectangle {
    id: root
    width: 1280
    height: 720

    readonly property string terminalFont: config.fontFamily
    property bool authenticating: false
    property string statusMessage: "READY"
    property color statusColor: config.active
    property string clockText: Qt.formatDateTime(new Date(), "yyyy-MM-dd HH:mm:ss")

    color: config.canvas

    Timer {
        interval: 1000
        running: true
        repeat: true
        triggeredOnStart: true
        onTriggered: clockText = Qt.formatDateTime(new Date(), "yyyy-MM-dd HH:mm:ss")
    }

    Connections {
        target: sddm

        function onLoginSucceeded() {
            authenticating = false
            statusColor = config.accent
            statusMessage = "SIGNED IN"
        }

        function onLoginFailed() {
            authenticating = false
            password.text = ""
            statusColor = config.error
            statusMessage = "SIGN-IN FAILED"
            password.forceActiveFocus()
        }

        function onInformationMessage(message) {
            statusColor = config.warning
            statusMessage = message && message.length > 0 ? message.toUpperCase() : "SYSTEM MESSAGE"
        }
    }

    function tryLogin() {
        if (authenticating) {
            return
        }

        authenticating = true
        statusColor = config.warning
        statusMessage = "VERIFYING"
        sddm.login(username.text, password.text, session.index)
    }

    Item {
        id: terminal
        width: Math.min(root.width - 96, 820)
        height: Math.min(root.height - 96, 560)
        anchors.centerIn: parent

        Column {
            anchors.fill: parent
            spacing: 0

            Text {
                width: parent.width
                text: "SYSTEM LOGIN"
                color: config.focus
                font.family: terminalFont
                font.pixelSize: 18
                font.bold: true
                font.letterSpacing: 1.4
            }

            Text {
                width: parent.width
                topPadding: 22
                text: "DATE: " + clockText.slice(0, 10) + "\nTIME: " + clockText.slice(11)
                color: config.secondary
                font.family: terminalFont
                font.pixelSize: 13
                lineHeight: 1.35
            }

            Text {
                width: parent.width
                topPadding: 20
                text: "----------------------------------------------------------------------------"
                color: config.terminalRule
                font.family: terminalFont
                font.pixelSize: 13
            }

            Row {
                width: parent.width
                height: 54
                spacing: 14

                Text {
                    width: 116
                    anchors.verticalCenter: parent.verticalCenter
                    text: "USER ID"
                    color: config.body
                    font.family: terminalFont
                    font.pixelSize: 14
                }

                TextBox {
                    id: username
                    width: parent.width - 130
                    height: 34
                    anchors.verticalCenter: parent.verticalCenter
                    text: userModel.lastUser
                    color: config.field
                    borderColor: config.terminalRule
                    focusColor: config.active
                    hoverColor: activeFocus ? config.active : config.rule
                    textColor: config.heading
                    radius: 0
                    font.family: terminalFont
                    font.pixelSize: 15
                    font.letterSpacing: 0.8

                    KeyNavigation.tab: password
                    KeyNavigation.backtab: rebootButton

                    Keys.onPressed: function(event) {
                        if (event.key === Qt.Key_Return || event.key === Qt.Key_Enter) {
                            root.tryLogin()
                            event.accepted = true
                        }
                    }
                }
            }

            Row {
                width: parent.width
                height: 54
                spacing: 14

                Text {
                    width: 116
                    anchors.verticalCenter: parent.verticalCenter
                    text: "PASSWORD"
                    color: config.body
                    font.family: terminalFont
                    font.pixelSize: 14
                }

                PasswordBox {
                    id: password
                    width: parent.width - 130
                    height: 34
                    anchors.verticalCenter: parent.verticalCenter
                    color: config.field
                    borderColor: config.terminalRule
                    focusColor: config.active
                    hoverColor: activeFocus ? config.active : config.rule
                    textColor: config.heading
                    radius: 0
                    font.family: terminalFont
                    font.pixelSize: 15
                    font.letterSpacing: 1.8

                    KeyNavigation.tab: session
                    KeyNavigation.backtab: username

                    Keys.onPressed: function(event) {
                        if (event.key === Qt.Key_Return || event.key === Qt.Key_Enter) {
                            root.tryLogin()
                            event.accepted = true
                        }
                    }
                }
            }

            Row {
                z: 1
                width: parent.width
                height: 54
                spacing: 14

                Text {
                    width: 116
                    anchors.verticalCenter: parent.verticalCenter
                    text: "SESSION"
                    color: config.body
                    font.family: terminalFont
                    font.pixelSize: 14
                }

                ComboBox {
                    id: session
                    width: parent.width - 130
                    height: 34
                    anchors.verticalCenter: parent.verticalCenter
                    model: sessionModel
                    onActiveFocusChanged: if (!activeFocus) close(false)
                    index: Math.max(0, sessionModel.lastIndex)
                    color: config.field
                    borderColor: config.terminalRule
                    focusColor: config.active
                    hoverColor: config.rule
                    menuColor: config.field
                    textColor: config.heading
                    arrowColor: config.field
                    arrowIcon: ""
                    Text {
                        anchors.right: parent.right
                        anchors.rightMargin: 7
                        anchors.verticalCenter: parent.verticalCenter
                        text: "⌄"
                        color: config.accent
                        font.family: terminalFont
                        font.pixelSize: 17
                    }
                    borderWidth: 1
                    font.family: terminalFont
                    font.pixelSize: 13

                    KeyNavigation.tab: loginButton
                    KeyNavigation.backtab: password
                }
            }

            Text {
                width: parent.width
                topPadding: 12
                text: "----------------------------------------------------------------------------"
                color: config.terminalRule
                font.family: terminalFont
                font.pixelSize: 13
            }

            Row {
                width: parent.width
                height: 44
                spacing: 14

                Text {
                    width: 116
                    anchors.verticalCenter: parent.verticalCenter
                    text: "STATUS"
                    color: config.body
                    font.family: terminalFont
                    font.pixelSize: 14
                }

                Text {
                    width: parent.width - 130
                    anchors.verticalCenter: parent.verticalCenter
                    textFormat: Text.PlainText
                    text: statusMessage + (authenticating ? " ..." : "")
                    color: statusColor
                    elide: Text.ElideRight
                    font.family: terminalFont
                    font.pixelSize: 14
                    font.bold: true
                }
            }

            Row {
                width: parent.width
                height: 50
                spacing: 22

                TerminalAction {
                    id: loginButton
                    label: "[ ENTER ] SIGN IN"
                    accent: config.active
                    activeAccent: config.accent
                    fontName: terminalFont
                    KeyNavigation.tab: shutdownButton
                    KeyNavigation.backtab: session
                    onTriggered: root.tryLogin()
                }

                TerminalAction {
                    id: shutdownButton
                    label: "[ F10 ] POWER OFF"
                    accent: config.border
                    activeAccent: config.error
                    fontName: terminalFont
                    KeyNavigation.tab: rebootButton
                    KeyNavigation.backtab: loginButton
                    onTriggered: sddm.powerOff()
                }

                TerminalAction {
                    id: rebootButton
                    label: "[ F11 ] REBOOT"
                    accent: config.border
                    activeAccent: config.warning
                    fontName: terminalFont
                    KeyNavigation.tab: username
                    KeyNavigation.backtab: shutdownButton
                    onTriggered: sddm.reboot()
                }
            }

        }
    }

    component TerminalAction: FocusScope {
        id: action
        property string label: "ACTION"
        property color accent: config.secondary
        property color activeAccent: config.accent
        property string fontName: config.fontFamily
        signal triggered()

        width: actionText.implicitWidth
        height: 38

        Text {
            id: actionText
            anchors.verticalCenter: parent.verticalCenter
            text: action.label
            color: action.activeFocus || mouse.containsMouse ? action.activeAccent : action.accent
            font.family: action.fontName
            font.pixelSize: 13
            font.bold: action.activeFocus || mouse.containsMouse
        }

        MouseArea {
            id: mouse
            anchors.fill: parent
            anchors.margins: -8
            hoverEnabled: true
            cursorShape: Qt.PointingHandCursor
            onClicked: action.triggered()
        }

        Keys.onPressed: function(event) {
            if (event.key === Qt.Key_Return || event.key === Qt.Key_Enter || event.key === Qt.Key_Space) {
                action.triggered()
                event.accepted = true
            }
        }
    }

    Shortcut {
        sequence: "F10"
        onActivated: sddm.powerOff()
    }

    Shortcut {
        sequence: "F11"
        onActivated: sddm.reboot()
    }

    Component.onCompleted: {
        if (username.text.length === 0) {
            username.forceActiveFocus()
        } else {
            password.forceActiveFocus()
        }
    }
}
